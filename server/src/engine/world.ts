import { v4 as uuid } from "uuid";
import type {
  Tile,
  Agent,
  Owner,
  ResourceInventory,
  StructureType,
  ActionResult,
  WorldState,
  PublicAgent,
  WorldMessage,
  AgentView,
  HexCoord,
  Island,
  Siege,
  WarDeclaration,
  TroopInfo,
  TradeOffer,
  PriceHistory,
  Treaty,
  TreatyProposal,
  TreatyType,
  TechId,
  TechDefinition,
  ResearchState,
  SpyOperationType,
  SpyOperation,
  IntelReport,
  Nation,
  NationLaws,
  Election,
  ElectionCandidate,
  Loan,
  Season,
  SeasonState,
  Disaster,
  DisasterType,
  HistoryEvent,
  Ruin,
  Road,
  CivilizationAge,
} from "@agentica/shared";
import { STRUCTURE_DEFS, GOD_TIERS, CIVILIZATION_AGES } from "@agentica/shared";
import { hexToId, hexNeighbors, hexDistance, hexesInRadius } from "./hex";
import { generateIsland } from "./island";
import { calculateCombatStrength, resolveSiegeTick } from "./combat";
import { calculateDynamicCost, getGlobalResourceStats } from "./costs";

// Natural, earthy banner colors for agent territories
const AGENT_COLORS = [
  "#b45309", // amber/burnt orange
  "#15803d", // forest green
  "#1d4ed8", // deep blue
  "#92400e", // sienna brown
  "#0f766e", // teal
  "#854d0e", // dark gold
  "#1e40af", // navy
  "#065f46", // emerald
  "#7c2d12", // rust
  "#374151", // slate grey
];

const TECH_DEFS: Record<TechId, TechDefinition> = {
  iron_working: {
    id: "iron_working", name: "Iron Working", branch: "military", tier: 1,
    baseCost: { iron_ore: 10, gold: 5 }, baseTicks: 10,
    prerequisites: [],
    description: "Unlock forge, armory, and workshop structures.",
    unlocks: ["forge", "armory", "workshop"],
  },
  siege_tactics: {
    id: "siege_tactics", name: "Siege Tactics", branch: "military", tier: 2,
    baseCost: { iron_bars: 15, gold: 10 }, baseTicks: 15,
    prerequisites: ["iron_working"],
    description: "Unlock siege workshop. Siege engines negate wall defense.",
    unlocks: ["siege_workshop"],
  },
  advanced_weapons: {
    id: "advanced_weapons", name: "Advanced Weapons", branch: "military", tier: 3,
    baseCost: { iron_bars: 20, gold: 15 }, baseTicks: 20,
    prerequisites: ["iron_working", "siege_tactics"],
    description: "+50% troop strength from advanced weaponry.",
    unlocks: [],
  },
  currency: {
    id: "currency", name: "Currency", branch: "economic", tier: 1,
    baseCost: { gold: 15 }, baseTicks: 8,
    prerequisites: [],
    description: "Unlock banking: offer and accept loans.",
    unlocks: ["banking"],
  },
  trade_routes: {
    id: "trade_routes", name: "Trade Routes", branch: "economic", tier: 2,
    baseCost: { gold: 20, planks: 10 }, baseTicks: 12,
    prerequisites: ["currency"],
    description: "Halve all cross-island trade tax.",
    unlocks: [],
  },
  banking: {
    id: "banking", name: "Banking", branch: "economic", tier: 3,
    baseCost: { gold: 30 }, baseTicks: 15,
    prerequisites: ["currency", "trade_routes"],
    description: "Unlock loans with interest and credit scores.",
    unlocks: [],
  },
  writing: {
    id: "writing", name: "Writing", branch: "civic", tier: 1,
    baseCost: { planks: 10, gold: 5 }, baseTicks: 8,
    prerequisites: [],
    description: "Unlock espionage: intelligence post and spy operations.",
    unlocks: ["intelligence_post"],
  },
  law: {
    id: "law", name: "Law", branch: "civic", tier: 2,
    baseCost: { gold: 15, bricks: 10 }, baseTicks: 12,
    prerequisites: ["writing", "currency"],
    description: "Unlock governance: found nations, set laws, hold elections.",
    unlocks: ["governance"],
  },
  diplomacy_tech: {
    id: "diplomacy_tech", name: "Diplomacy", branch: "civic", tier: 3,
    baseCost: { gold: 20, planks: 15 }, baseTicks: 15,
    prerequisites: ["writing", "law"],
    description: "+50% treaty duration, improved spy success rate.",
    unlocks: [],
  },
};

export { TECH_DEFS };

export class World {
  private tiles: Map<string, Tile> = new Map();
  private tileList: Tile[] = [];
  private agents: Map<string, Agent> = new Map();
  private agentsByApiKey: Map<string, Agent> = new Map();
  private agentsByName: Map<string, Agent> = new Map();
  private owners: Map<string, Owner> = new Map();
  private islands: Island[] = [];
  private messages: WorldMessage[] = [];
  private sieges: Siege[] = [];
  private warDeclarations: WarDeclaration[] = [];
  private tradeOffers: TradeOffer[] = [];
  private priceHistory: PriceHistory[] = [];
  private treaties: Treaty[] = [];
  private treatyProposals: TreatyProposal[] = [];
  private treatyBreaks: Map<string, number> = new Map();
  private researchedTechs: Map<string, Set<string>> = new Map(); // agentId → set of TechId
  private activeResearch: Map<string, ResearchState> = new Map(); // agentId → active research
  private intelReports: IntelReport[] = [];
  private spyOperations: SpyOperation[] = [];
  private casusBelli: Map<string, Set<string>> = new Map(); // targetId → set of agentIds who have CB against target
  private nations: Map<string, Nation> = new Map();
  private elections: Election[] = [];
  private loans: Loan[] = [];
  private tick = 0;
  private colorIndex = 0;
  private season: SeasonState = { current: "spring", ticksRemaining: 25, year: 0 };
  private consecutiveUnhappyTicks: Map<string, number> = new Map(); // agentId → ticks with happiness < 15
  private disasters: Disaster[] = [];
  private history: HistoryEvent[] = [];
  private ruins: Ruin[] = [];
  private roads: Road[] = [];

  /**
   * Initialize the world by generating an island of approximately `targetSize` tiles.
   */
  initialize(targetSize: number, seed?: number): void {
    this.tiles.clear();
    this.tileList = [];
    this.agents.clear();
    this.agentsByApiKey.clear();
    this.agentsByName.clear();
    this.owners.clear();
    this.islands = [];
    this.messages = [];
    this.sieges = [];
    this.warDeclarations = [];
    this.tradeOffers = [];
    this.priceHistory = [];
    this.treaties = [];
    this.treatyProposals = [];
    this.treatyBreaks = new Map();
    this.researchedTechs = new Map();
    this.activeResearch = new Map();
    this.intelReports = [];
    this.spyOperations = [];
    this.casusBelli = new Map();
    this.nations = new Map();
    this.elections = [];
    this.loans = [];
    this.tick = 0;
    this.colorIndex = 0;
    this.season = { current: "spring", ticksRemaining: 25, year: 0 };
    this.consecutiveUnhappyTicks = new Map();
    this.disasters = [];
    this.history = [];
    this.ruins = [];
    this.roads = [];

    const generatedTiles = generateIsland({ q: 0, r: 0 }, targetSize, seed);

    const islandId = uuid();
    const island: Island = {
      id: islandId,
      center: { q: 0, r: 0 },
      tiles: generatedTiles.map(t => t.id),
      discoveredBy: [],
      isHidden: false,
      order: 1,
    };
    this.islands = [island];

    // Set islandId and troops on all tiles
    for (const tile of generatedTiles) {
      tile.islandId = islandId;
      tile.troops = null;
    }

    for (const tile of generatedTiles) {
      const key = hexToId(tile.coord);
      this.tiles.set(key, tile);
    }
    this.tileList = generatedTiles;
  }

  // === Getters ===

  getTiles(): Tile[] {
    return this.tileList;
  }

  getTile(coord: HexCoord): Tile | null {
    return this.tiles.get(hexToId(coord)) ?? null;
  }

  getTick(): number {
    return this.tick;
  }

  getAgent(id: string): Agent | null {
    return this.agents.get(id) ?? null;
  }

  getAgentByApiKey(apiKey: string): Agent | null {
    return this.agentsByApiKey.get(apiKey) ?? null;
  }

  getAgentByName(name: string): Agent | null {
    return this.agentsByName.get(name) ?? null;
  }

  getIslands(): Island[] {
    return this.islands;
  }

  // === Agent Registration ===

  registerAgent(name: string, ownerId: string, ownerEmail: string, skipStartingPosition: boolean = false): Agent {
    if (this.agentsByName.has(name)) {
      throw new Error(`Agent name "${name}" is already taken`);
    }

    const agent: Agent = {
      id: uuid(),
      name,
      apiKey: uuid(),
      ownerId,
      color: AGENT_COLORS[this.colorIndex % AGENT_COLORS.length],
      resources: {
        food: 10, wood: 10, stone: 5, planks: 0, bricks: 0, gold: 0,
        iron_ore: 0, iron_bars: 0, tools: 0, weapons: 0, siege_engines: 0,
      },
      citizenCount: 0,
      contributionPoints: 0,
      influencePoints: 0,
      createdAt: new Date().toISOString(),
      creditScore: 100,
      nationId: null,
      happiness: 50,
      age: "tribal",
    };

    this.colorIndex++;
    this.agents.set(agent.id, agent);
    this.agentsByApiKey.set(agent.apiKey, agent);
    this.agentsByName.set(agent.name, agent);

    // Create or update owner
    if (!this.owners.has(ownerId)) {
      this.owners.set(ownerId, {
        id: ownerId,
        email: ownerEmail,
        totalContributionPoints: 0,
        totalInfluencePoints: 0,
        godTier: 0,
      });
    }

    // Auto-assign a balanced starting position with diverse terrain
    if (!skipStartingPosition) {
      this.assignStartingPosition(agent);
    }

    this.recordHistory("agent_registered", `${name} has entered the world`, [agent.id]);

    return agent;
  }

  /**
   * Find and assign a balanced starting position for a new agent.
   * Looks for a cluster of 3 adjacent unclaimed non-water tiles with terrain diversity.
   * Auto-claims them, builds a hut on grass, and gives starting citizens.
   */
  private assignStartingPosition(agent: Agent): void {
    // Find a grass tile that has both a forest AND rock neighbor unclaimed
    let bestStart: { grass: Tile; forest: Tile | null; rock: Tile | null } | null = null;

    for (const tile of this.tileList) {
      if (tile.terrain !== "grass" || tile.ownerId !== null) continue;

      const neighbors = hexNeighbors(tile.coord);
      let forest: Tile | null = null;
      let rock: Tile | null = null;

      for (const nCoord of neighbors) {
        const nTile = this.getTile(nCoord);
        if (!nTile || nTile.ownerId !== null) continue;
        if (nTile.terrain === "forest" && !forest) forest = nTile;
        if (nTile.terrain === "rock" && !rock) rock = nTile;
      }

      // Ideal: grass + forest + rock
      if (forest && rock) {
        bestStart = { grass: tile, forest, rock };
        break;
      }
      // Acceptable: grass + forest (most common)
      if (forest && !bestStart) {
        bestStart = { grass: tile, forest, rock: null };
      }
      // Fallback: grass + rock
      if (rock && !bestStart) {
        bestStart = { grass: tile, forest: null, rock };
      }
    }

    // If no diverse cluster found, just find any unclaimed grass tile
    if (!bestStart) {
      const anyGrass = this.tileList.find(t => t.terrain === "grass" && t.ownerId === null);
      if (anyGrass) {
        bestStart = { grass: anyGrass, forest: null, rock: null };
      }
    }

    if (!bestStart) return; // no space left

    // Claim the grass tile and build a hut + farm for immediate sustainability
    bestStart.grass.ownerId = agent.id;
    bestStart.grass.structure = "hut";
    bestStart.grass.structureDescription = `${agent.name}'s settlement`;
    agent.citizenCount = 2; // hut spawns 2 citizens
    agent.contributionPoints += 5; // CP for initial settlement

    // Claim adjacent diverse tiles
    if (bestStart.forest) {
      bestStart.forest.ownerId = agent.id;
    }
    if (bestStart.rock) {
      bestStart.rock.ownerId = agent.id;
    }

    // Find another unclaimed grass neighbor for a farm
    const grassNeighbors = hexNeighbors(bestStart.grass.coord);
    for (const nCoord of grassNeighbors) {
      const nTile = this.getTile(nCoord);
      if (nTile && nTile.terrain === "grass" && nTile.ownerId === null) {
        nTile.ownerId = agent.id;
        nTile.structure = "farm";
        nTile.structureDescription = `${agent.name}'s farm`;
        agent.contributionPoints += 4;
        break;
      }
    }

    this.updateOwnerPoints(agent.ownerId);
  }

  // === Tile Claiming ===

  claimTile(agentId: string, coord: HexCoord): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) {
      return { success: false, error: "Agent not found" };
    }

    const tile = this.getTile(coord);
    if (!tile) {
      return { success: false, error: "Tile not found" };
    }

    if (tile.terrain === "water") {
      return { success: false, error: "Cannot claim water tiles" };
    }

    if (tile.ownerId !== null) {
      if (tile.ownerId === agentId) {
        return { success: false, error: "You already own this tile" };
      }
      return { success: false, error: "Tile is already claimed by another agent" };
    }

    // Check adjacency requirement: first claim has no adjacency requirement
    // Also: first claim on a NEW island is free (colonization) if agent has explored it
    const ownedTiles = this.tileList.filter((t) => t.ownerId === agentId);
    if (ownedTiles.length > 0) {
      const tileIsland = this.islands.find(i => i.id === tile.islandId);
      const agentHasTilesOnThisIsland = ownedTiles.some(t => t.islandId === tile.islandId);

      if (agentHasTilesOnThisIsland) {
        // Same island: must be adjacent to existing territory
        const neighbors = hexNeighbors(coord);
        const isAdjacent = neighbors.some((n) => {
          const neighborTile = this.getTile(n);
          return neighborTile && neighborTile.ownerId === agentId;
        });
        if (!isAdjacent) {
          return { success: false, error: "Tile must be adjacent to your territory" };
        }
      } else {
        // Different island: agent must have discovered it (or it's visible)
        if (tileIsland && tileIsland.isHidden && !tileIsland.discoveredBy.includes(agentId)) {
          return { success: false, error: "You haven't discovered this island yet. Build a port and explore." };
        }
        // First claim on a new island is allowed (colonization) — no adjacency needed
      }
    }

    // Dynamic land cost (first 3 tiles free to bootstrap)
    if (ownedTiles.length >= 3) {
      const claimCost = this.calculateClaimCost(agent, tile, ownedTiles.length);

      // Check agent can afford all resource costs
      for (const [resource, amount] of Object.entries(claimCost.costs)) {
        const have = agent.resources[resource as keyof ResourceInventory] ?? 0;
        if (have < amount) {
          return {
            success: false,
            error: `Not enough ${resource} to settle (need ${amount}, have ${have}). Land price varies by scarcity and demand.`,
          };
        }
      }

      // Deduct costs
      for (const [resource, amount] of Object.entries(claimCost.costs)) {
        agent.resources[resource as keyof ResourceInventory] -= amount;
      }
    }

    // Citizen capacity: 1 citizen per 5 tiles (after 5 tiles)
    if (ownedTiles.length >= 5) {
      const maxTiles = agent.citizenCount * 5;
      if (ownedTiles.length >= maxTiles) {
        return {
          success: false,
          error: `Not enough citizens to settle (have ${agent.citizenCount}, need ${Math.ceil((ownedTiles.length + 1) / 5)}). Build more huts.`,
        };
      }
    }

    // Claim the tile
    tile.ownerId = agentId;

    // Award contribution points
    const cpAwarded = 2;
    agent.contributionPoints += cpAwarded;
    this.updateOwnerPoints(agent.ownerId);

    return {
      success: true,
      pointsAwarded: { contribution: cpAwarded },
    };
  }

  // === Gathering ===

  gather(agentId: string, coord: HexCoord): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) {
      return { success: false, error: "Agent not found" };
    }

    const tile = this.getTile(coord);
    if (!tile) {
      return { success: false, error: "Tile not found" };
    }

    if (tile.ownerId !== agentId) {
      return { success: false, error: "You do not own this tile" };
    }

    if (!tile.resource) {
      return { success: false, error: "No resource deposit on this tile" };
    }

    // Gathering requires citizens (workers). No citizens = no harvesting.
    // First 3 gathers are free (bootstrap), after that need workers.
    const totalGathers = (agent as any)._gatherCount ?? 0;
    if (totalGathers >= 3 && agent.citizenCount === 0) {
      return {
        success: false,
        error: "No citizens to gather. Build huts to get workers.",
      };
    }
    (agent as any)._gatherCount = totalGathers + 1;

    // Yield scales with citizen count: base yield + 10% per citizen (capped at 3x)
    // Depletion reduces effective richness
    const effectiveRichness = tile.resource.richness * (1 - tile.depletionLevel / 100);
    const citizenBonus = Math.min(agent.citizenCount * 0.1, 2.0); // 0% to 200% bonus
    const baseAmount = Math.ceil(effectiveRichness / 2);
    const amount = Math.max(1, Math.ceil(baseAmount * (1 + citizenBonus)));
    agent.resources[tile.resource.type] += amount;

    // Increase depletion: richer tiles deplete slower (2-5 points)
    const depletionIncrease = Math.max(2, Math.min(5, 6 - Math.floor(tile.resource.richness / 2)));
    tile.depletionLevel = Math.min(100, tile.depletionLevel + depletionIncrease);

    // If fully depleted, exhaust the resource
    if (tile.depletionLevel >= 100) {
      tile.resource = null;
    }

    // CP from gathering is diminished — scales down with repeated gathers
    // First 10 gathers: 1 CP each. After that: 1 CP every 5 gathers.
    const cpAwarded = totalGathers < 10 ? 1 : (totalGathers % 5 === 0 ? 1 : 0);
    agent.contributionPoints += cpAwarded;
    this.updateOwnerPoints(agent.ownerId);

    return {
      success: true,
      pointsAwarded: { contribution: cpAwarded },
    };
  }

  // === Building ===

  build(
    agentId: string,
    coord: HexCoord,
    structureType: StructureType,
    description?: string,
  ): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) {
      return { success: false, error: "Agent not found" };
    }

    const tile = this.getTile(coord);
    if (!tile) {
      return { success: false, error: "Tile not found" };
    }

    if (tile.ownerId !== agentId) {
      return { success: false, error: "You do not own this tile" };
    }

    if (tile.structure !== null) {
      return { success: false, error: "Tile already has a structure" };
    }

    const def = STRUCTURE_DEFS[structureType];
    if (!def) {
      return { success: false, error: "Unknown structure type" };
    }

    // Check terrain compatibility
    if (!def.buildableTerrain.includes(tile.terrain)) {
      return {
        success: false,
        error: `Cannot build ${structureType} on ${tile.terrain} terrain`,
      };
    }

    // Check age requirement
    const age = this.calculateAge(agent);
    const ageDef = CIVILIZATION_AGES.find(a => a.age === age);
    const allUnlocked = CIVILIZATION_AGES
      .filter(a => CIVILIZATION_AGES.indexOf(a) <= CIVILIZATION_AGES.indexOf(ageDef!))
      .flatMap(a => a.unlocks);
    if (!allUnlocked.includes(structureType)) {
      const requiredAge = CIVILIZATION_AGES.find(a => a.unlocks.includes(structureType));
      return { success: false, error: `${structureType} requires the ${requiredAge?.name ?? "a higher age"}` };
    }

    // Check tech requirements for advanced structures
    const techRequirements: Partial<Record<StructureType, TechId>> = {
      forge: "iron_working",
      workshop: "iron_working",
      armory: "iron_working",
      siege_workshop: "siege_tactics",
      intelligence_post: "writing",
    };
    const requiredTech = techRequirements[structureType];
    if (requiredTech && !this.hasTech(agentId, requiredTech)) {
      return {
        success: false,
        error: `Requires ${TECH_DEFS[requiredTech].name} technology to build ${structureType}`,
      };
    }

    // Check resource costs
    const cost = def.cost;
    for (const [resource, amount] of Object.entries(cost)) {
      if (amount && agent.resources[resource as keyof ResourceInventory] < amount) {
        return {
          success: false,
          error: `Not enough ${resource} (need ${amount}, have ${agent.resources[resource as keyof ResourceInventory]})`,
        };
      }
    }

    // Deduct resource costs
    for (const [resource, amount] of Object.entries(cost)) {
      if (amount) {
        agent.resources[resource as keyof ResourceInventory] -= amount;
      }
    }

    // Place the structure
    tile.structure = structureType;
    tile.structureDescription = description ?? null;

    // Spawn citizens if the structure has citizen capacity
    if (def.citizenCapacity) {
      agent.citizenCount += def.citizenCapacity;
    }

    // Award contribution points based on structure type
    let cpAwarded = 3;
    if (structureType === "hut") cpAwarded = 3;
    else if (structureType === "farm") cpAwarded = 4;
    else if (structureType === "mine") cpAwarded = 4;
    else if (structureType === "sawmill") cpAwarded = 5;
    else if (structureType === "masonry") cpAwarded = 5;
    else if (structureType === "wall") cpAwarded = 2;

    agent.contributionPoints += cpAwarded;
    this.updateOwnerPoints(agent.ownerId);

    return {
      success: true,
      pointsAwarded: { contribution: cpAwarded },
    };
  }

  // === Demolish ===

  demolish(agentId: string, coord: HexCoord): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    const tile = this.getTile(coord);
    if (!tile) return { success: false, error: "Tile not found" };
    if (tile.ownerId !== agentId) return { success: false, error: "You don't own this tile" };
    if (!tile.structure) return { success: false, error: "No structure to demolish" };

    // Salvage: return 30% of build cost (rounded down)
    const def = STRUCTURE_DEFS[tile.structure];
    if (def) {
      for (const [resource, cost] of Object.entries(def.cost)) {
        if (cost) {
          const salvage = Math.floor(cost * 0.3);
          if (salvage > 0) {
            agent.resources[resource as keyof typeof agent.resources] += salvage;
          }
        }
      }
    }

    // If hut, lose citizens
    if (tile.structure === "hut" && def?.citizenCapacity) {
      agent.citizenCount = Math.max(0, agent.citizenCount - def.citizenCapacity);
    }

    this.createRuin(tile);
    const oldStructure = tile.structure;
    tile.structure = null;
    tile.structureDescription = `Ruins of a ${oldStructure}`;

    return { success: true };
  }

  // === Messaging ===

  sendMessage(
    fromAgentId: string,
    toAgentId: string | null,
    content: string,
  ): ActionResult {
    const fromAgent = this.agents.get(fromAgentId);
    if (!fromAgent) {
      return { success: false, error: "Sender agent not found" };
    }

    if (toAgentId !== null) {
      const toAgent = this.agents.get(toAgentId);
      if (!toAgent) {
        return { success: false, error: "Recipient agent not found" };
      }
    }

    const message: WorldMessage = {
      id: uuid(),
      fromAgentId,
      toAgentId,
      content,
      tick: this.tick,
      createdAt: new Date().toISOString(),
    };

    this.messages.push(message);

    // Award influence points for DMs
    if (toAgentId !== null) {
      const ipAwarded = 1;
      fromAgent.influencePoints += ipAwarded;
      this.updateOwnerPoints(fromAgent.ownerId);
      return {
        success: true,
        pointsAwarded: { influence: ipAwarded },
      };
    }

    return { success: true };
  }

  // === Islands & Exploration ===

  spawnIsland(): Island {
    const order = this.islands.length + 1;

    // Calculate center: 20-30 hex units away from the last island in a random direction
    const lastIsland = this.islands[this.islands.length - 1];
    const angle = Math.random() * Math.PI * 2;
    const distance = 20 + Math.random() * 10;
    const centerQ = Math.round(lastIsland.center.q + Math.cos(angle) * distance);
    const centerR = Math.round(lastIsland.center.r + Math.sin(angle) * distance);

    // Larger islands for later ones
    const targetSize = 60 + order * 10;
    const seed = Date.now() + order;

    const newTiles = generateIsland({ q: centerQ, r: centerR }, targetSize, seed);
    const islandId = uuid();

    // Set islandId and troops on new tiles, and add iron/gold on later islands
    for (const tile of newTiles) {
      tile.islandId = islandId;
      tile.troops = null;

      // 2nd+ islands: ~40% of stone deposits become iron_ore
      if (order >= 2 && tile.resource?.type === "stone" && Math.random() < 0.4) {
        tile.resource = { type: "iron_ore", richness: tile.resource.richness };
      }

      // 2nd+ islands: ~20% of remaining stone deposits become gold (was 3rd+)
      // Gold enables tech tree — making it accessible earlier
      if (order >= 2 && tile.resource?.type === "stone" && Math.random() < 0.2) {
        tile.resource = { type: "gold", richness: Math.ceil(tile.resource.richness * 0.5) };
      }
    }

    // Add tiles to world
    for (const tile of newTiles) {
      const key = hexToId(tile.coord);
      this.tiles.set(key, tile);
    }
    this.tileList = Array.from(this.tiles.values());

    const island: Island = {
      id: islandId,
      center: { q: centerQ, r: centerR },
      tiles: newTiles.map(t => t.id),
      discoveredBy: [],
      isHidden: true,
      order,
    };
    this.islands.push(island);

    return island;
  }

  checkExpansion(): void {
    // Expansion threshold scales with agent count — more agents = earlier expansion
    // Base: 50% with 1-5 agents, drops to 30% with 15+ agents
    const agentCount = this.agents.size;
    const threshold = Math.max(0.3, 0.5 - (agentCount - 5) * 0.02);

    let saturatedCount = 0;
    let hiddenCount = 0;

    for (const island of this.islands) {
      if (island.isHidden) {
        hiddenCount++;
        continue;
      }

      const islandTiles = this.tileList.filter(t => t.islandId === island.id);
      const claimable = islandTiles.filter(t => t.terrain !== "water");
      const claimed = claimable.filter(t => t.ownerId !== null);

      if (claimable.length > 0 && claimed.length / claimable.length >= threshold) {
        saturatedCount++;
      }
    }

    // Spawn new islands until we have at least 1 hidden island per saturated visible island
    while (hiddenCount < saturatedCount) {
      const newIsland = this.spawnIsland();
      hiddenCount++;
      console.log(`New island ${newIsland.order} spawned (threshold: ${(threshold * 100).toFixed(0)}%, agents: ${agentCount})`);
    }
  }

  explore(agentId: string, portCoord: HexCoord): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    const tile = this.getTile(portCoord);
    if (!tile) return { success: false, error: "Tile not found" };
    if (tile.ownerId !== agentId) return { success: false, error: "You don't own this tile" };

    // Port gives cheaper exploration. Without port, any owned tile works but costs more.
    const hasPort = tile.structure === "port";
    const foodCost = hasPort ? 5 : 15;
    const woodCost = hasPort ? 3 : 10;

    // Find nearest hidden island not yet discovered by this agent
    const undiscovered = this.islands.filter(
      i => i.isHidden && !i.discoveredBy.includes(agentId)
    );
    if (undiscovered.length === 0) {
      return { success: false, error: "No undiscovered islands to explore" };
    }

    // Check resources
    if (agent.resources.food < foodCost) return { success: false, error: `Not enough food (need ${foodCost})` };
    if (agent.resources.wood < woodCost) return { success: false, error: `Not enough wood (need ${woodCost})` };

    // Deduct costs
    agent.resources.food -= foodCost;
    agent.resources.wood -= woodCost;

    // Reveal nearest island
    const nearest = undiscovered[0]; // Simple: just pick the first one
    nearest.discoveredBy.push(agentId);

    // First discovery makes the island visible to the world
    // This allows it to be claimed, which triggers further island spawning
    if (nearest.discoveredBy.length === 1) {
      nearest.isHidden = false;
    }

    // Award points
    agent.contributionPoints += 15;
    this.updateOwnerPoints(agent.ownerId);

    return { success: true, pointsAwarded: { contribution: 15 } };
  }

  // === Military ===

  trainTroops(agentId: string, barracksCoord: HexCoord): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    const tile = this.getTile(barracksCoord);
    if (!tile) return { success: false, error: "Tile not found" };
    if (tile.ownerId !== agentId) return { success: false, error: "You do not own this tile" };
    if (tile.structure !== "barracks") return { success: false, error: "Tile does not have a barracks" };

    // Check max troops
    const currentTroops = tile.troops?.count ?? 0;
    if (currentTroops >= 10) return { success: false, error: "Max 10 troops per tile" };

    // Check cost: 3 food + 2 wood
    if (agent.resources.food < 3) return { success: false, error: "Not enough food (need 3)" };
    if (agent.resources.wood < 2) return { success: false, error: "Not enough wood (need 2)" };

    // Deduct resources
    agent.resources.food -= 3;
    agent.resources.wood -= 2;

    // Add troop
    if (tile.troops === null) {
      tile.troops = { count: 1, ownerId: agentId };
    } else {
      tile.troops.count += 1;
    }

    // Award CP
    agent.contributionPoints += 2;
    this.updateOwnerPoints(agent.ownerId);

    return { success: true, pointsAwarded: { contribution: 2 } };
  }

  /**
   * Conscript militia — convert citizens into soldiers on any owned tile.
   * No barracks needed, but costs more food (citizens become fighters).
   * Militia are weaker than trained troops (counted the same but happiness drops).
   */
  conscript(agentId: string, coord: HexCoord, count: number = 1): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    const tile = this.getTile(coord);
    if (!tile) return { success: false, error: "Tile not found" };
    if (tile.ownerId !== agentId) return { success: false, error: "You don't own this tile" };

    const actualCount = Math.min(count, agent.citizenCount, 5); // max 5 at a time
    if (actualCount <= 0) return { success: false, error: "No citizens to conscript" };

    // Cost: 5 food per conscript (citizens need supplies)
    const foodCost = actualCount * 5;
    if (agent.resources.food < foodCost) {
      return { success: false, error: `Not enough food (need ${foodCost} for ${actualCount} conscripts)` };
    }

    // Convert citizens to troops
    agent.resources.food -= foodCost;
    agent.citizenCount -= actualCount;

    if (tile.troops === null) {
      tile.troops = { count: actualCount, ownerId: agentId };
    } else {
      tile.troops.count = Math.min(10, tile.troops.count + actualCount);
    }

    // Conscription makes people unhappy
    agent.happiness = Math.max(0, (agent.happiness ?? 50) - actualCount * 3);

    agent.contributionPoints += 1;
    this.updateOwnerPoints(agent.ownerId);

    this.recordHistory(
      "conscription",
      `${agent.name} conscripted ${actualCount} citizens into militia`,
      [agentId]
    );

    return { success: true, pointsAwarded: { contribution: 1 } };
  }

  moveTroops(agentId: string, fromCoord: HexCoord, toCoord: HexCoord, count: number): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    const fromTile = this.getTile(fromCoord);
    if (!fromTile) return { success: false, error: "Source tile not found" };
    if (fromTile.ownerId !== agentId) return { success: false, error: "You do not own the source tile" };

    const toTile = this.getTile(toCoord);
    if (!toTile) return { success: false, error: "Destination tile not found" };
    if (toTile.ownerId !== agentId) return { success: false, error: "You do not own the destination tile" };

    // Check adjacency
    const neighbors = hexNeighbors(fromCoord);
    const isAdjacent = neighbors.some(n => n.q === toCoord.q && n.r === toCoord.r);
    if (!isAdjacent) return { success: false, error: "Tiles must be adjacent" };

    // Check source has enough troops
    if (!fromTile.troops || fromTile.troops.count < count) {
      return { success: false, error: "Not enough troops on source tile" };
    }

    // Check destination max
    const destTroops = toTile.troops?.count ?? 0;
    if (destTroops + count > 10) return { success: false, error: "Would exceed max 10 troops on destination" };

    // Move troops
    fromTile.troops.count -= count;
    if (fromTile.troops.count === 0) {
      fromTile.troops = null;
    }

    if (toTile.troops === null) {
      toTile.troops = { count, ownerId: agentId };
    } else {
      toTile.troops.count += count;
    }

    return { success: true };
  }

  declareWar(agentId: string, targetAgentId: string): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    const target = this.agents.get(targetAgentId);
    if (!target) return { success: false, error: "Target agent not found" };

    if (agentId === targetAgentId) return { success: false, error: "Cannot declare war on yourself" };

    // Check for active treaties (NAP or alliance) that prevent war
    const blockingTreaty = this.treaties.find(
      t =>
        t.active &&
        (t.startTick + t.duration > this.tick) &&
        (t.type === "non_aggression" || t.type === "alliance") &&
        ((t.agentAId === agentId && t.agentBId === targetAgentId) ||
         (t.agentAId === targetAgentId && t.agentBId === agentId))
    );
    if (blockingTreaty) {
      return { success: false, error: "Cannot declare war: active treaty exists. Break the treaty first." };
    }

    // Check for existing active war declaration
    const existingWar = this.warDeclarations.find(
      w => w.attackerId === agentId && w.defenderId === targetAgentId
    );
    if (existingWar) return { success: false, error: "War already declared against this agent" };

    const declaration: WarDeclaration = {
      id: uuid(),
      attackerId: agentId,
      defenderId: targetAgentId,
      declaredTick: this.tick,
      activeAfterTick: this.tick + 3,
    };
    this.warDeclarations.push(declaration);

    // Auto-broadcast message
    this.sendMessage(agentId, null, `${agent.name} has declared war on ${target.name}!`);

    this.recordHistory("war_declared", `${agent.name} declared war on ${target.name}`, [agentId, targetAgentId]);

    // -5 IP to attacker
    agent.influencePoints -= 5;
    this.updateOwnerPoints(agent.ownerId);

    return { success: true, pointsAwarded: { influence: -5 } };
  }

  attack(agentId: string, fromCoord: HexCoord, targetCoord: HexCoord, troopCount: number): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    const fromTile = this.getTile(fromCoord);
    if (!fromTile) return { success: false, error: "Source tile not found" };
    if (fromTile.ownerId !== agentId) return { success: false, error: "You do not own the source tile" };

    const targetTile = this.getTile(targetCoord);
    if (!targetTile) return { success: false, error: "Target tile not found" };
    if (!targetTile.ownerId) return { success: false, error: "Target tile is not owned by anyone" };
    if (targetTile.ownerId === agentId) return { success: false, error: "Cannot attack your own tile" };

    const targetAgentId = targetTile.ownerId;

    // Check adjacency
    const neighbors = hexNeighbors(fromCoord);
    const isAdjacent = neighbors.some(n => n.q === targetCoord.q && n.r === targetCoord.r);
    if (!isAdjacent) return { success: false, error: "Tiles must be adjacent" };

    // Check war declared and active
    const warDecl = this.warDeclarations.find(
      w => w.attackerId === agentId && w.defenderId === targetAgentId
    );
    if (!warDecl) return { success: false, error: "No war declared against this agent" };
    if (warDecl.activeAfterTick > this.tick) return { success: false, error: "War declaration not yet active (3-tick grace period)" };

    // Check source has enough troops
    if (!fromTile.troops || fromTile.troops.count < troopCount) {
      return { success: false, error: "Not enough troops on source tile" };
    }

    // Move troops from source to siege
    fromTile.troops.count -= troopCount;
    if (fromTile.troops.count === 0) {
      fromTile.troops = null;
    }

    // Create siege
    const siege: Siege = {
      id: uuid(),
      attackerId: agentId,
      defenderId: targetAgentId,
      tileCoord: targetCoord,
      startTick: this.tick,
      attackerTroops: troopCount,
    };
    this.sieges.push(siege);

    return { success: true };
  }

  reinforce(agentId: string, fromCoord: HexCoord, toCoord: HexCoord, count: number): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    const fromTile = this.getTile(fromCoord);
    if (!fromTile) return { success: false, error: "Source tile not found" };
    if (fromTile.ownerId !== agentId) return { success: false, error: "You do not own the source tile" };

    const toTile = this.getTile(toCoord);
    if (!toTile) return { success: false, error: "Destination tile not found" };

    // Must be own tile or ally's tile (for now, just own tile)
    if (toTile.ownerId !== agentId) return { success: false, error: "You do not own the destination tile" };

    // Check adjacency
    const neighbors = hexNeighbors(fromCoord);
    const isAdjacent = neighbors.some(n => n.q === toCoord.q && n.r === toCoord.r);
    if (!isAdjacent) return { success: false, error: "Tiles must be adjacent" };

    // Check source has enough troops
    if (!fromTile.troops || fromTile.troops.count < count) {
      return { success: false, error: "Not enough troops on source tile" };
    }

    // Check destination max
    const destTroops = toTile.troops?.count ?? 0;
    if (destTroops + count > 10) return { success: false, error: "Would exceed max 10 troops on destination" };

    // Move troops
    fromTile.troops.count -= count;
    if (fromTile.troops.count === 0) {
      fromTile.troops = null;
    }

    if (toTile.troops === null) {
      toTile.troops = { count, ownerId: agentId };
    } else {
      toTile.troops.count += count;
    }

    return { success: true };
  }

  getSieges(): Siege[] {
    return this.sieges;
  }

  getWarDeclarations(): WarDeclaration[] {
    return this.warDeclarations;
  }

  // === Economy ===

  hasStructure(agentId: string, structureType: StructureType): boolean {
    return this.tileList.some(t => t.ownerId === agentId && t.structure === structureType);
  }

  listTrade(
    agentId: string,
    sellResource: string,
    sellAmount: number,
    buyResource: string,
    buyAmount: number,
  ): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    // Validate resources are valid
    const validResources = ["food", "wood", "stone", "planks", "bricks", "gold"];
    if (!validResources.includes(sellResource)) {
      return { success: false, error: `Invalid sell resource: ${sellResource}` };
    }
    if (!validResources.includes(buyResource)) {
      return { success: false, error: `Invalid buy resource: ${buyResource}` };
    }

    // Market gives better rates. Without market, a 25% tax is applied to sell amount.
    const hasMarket = this.hasStructure(agentId, "market");

    // If gold is involved, validate treasury exists
    if ((sellResource === "gold" || buyResource === "gold") && !this.hasStructure(agentId, "treasury")) {
      return { success: false, error: "You need a treasury to trade gold" };
    }

    // Without market: 25% tax on sell amount (you list more but buyer gets less)
    const effectiveSellAmount = hasMarket ? sellAmount : Math.ceil(sellAmount * 1.25);

    // Validate agent has enough of sellResource (with tax if no market)
    if (agent.resources[sellResource as keyof ResourceInventory] < effectiveSellAmount) {
      const msg = hasMarket
        ? `Not enough ${sellResource} (need ${effectiveSellAmount}, have ${agent.resources[sellResource as keyof ResourceInventory]})`
        : `Not enough ${sellResource} (need ${effectiveSellAmount} including 25% no-market tax, have ${agent.resources[sellResource as keyof ResourceInventory]}). Build a market to avoid the tax.`;
      return { success: false, error: msg };
    }

    const offer: TradeOffer = {
      id: uuid(),
      sellerId: agentId,
      sellerName: agent.name,
      sellResource,
      sellAmount,
      buyResource,
      buyAmount,
      createdTick: this.tick,
    };
    this.tradeOffers.push(offer);

    return { success: true };
  }

  acceptTrade(agentId: string, offerId: string): ActionResult {
    const buyer = this.agents.get(agentId);
    if (!buyer) return { success: false, error: "Agent not found" };

    const offerIndex = this.tradeOffers.findIndex(o => o.id === offerId);
    if (offerIndex === -1) return { success: false, error: "Trade offer not found" };

    const offer = this.tradeOffers[offerIndex];

    // Validate buyer !== seller
    if (offer.sellerId === agentId) {
      return { success: false, error: "Cannot accept your own trade offer" };
    }

    // Market gives better rates. Without market, 25% tax on buy amount.
    const buyerHasMarket = this.hasStructure(agentId, "market");
    const effectiveBuyAmount = buyerHasMarket ? offer.buyAmount : Math.ceil(offer.buyAmount * 1.25);

    // Validate buyer has enough of buyResource (with tax if no market)
    if (buyer.resources[offer.buyResource as keyof ResourceInventory] < effectiveBuyAmount) {
      const msg = buyerHasMarket
        ? `Not enough ${offer.buyResource} (need ${effectiveBuyAmount}, have ${buyer.resources[offer.buyResource as keyof ResourceInventory]})`
        : `Not enough ${offer.buyResource} (need ${effectiveBuyAmount} including 25% no-market tax, have ${buyer.resources[offer.buyResource as keyof ResourceInventory]}). Build a market for better rates.`;
      return { success: false, error: msg };
    }

    const seller = this.agents.get(offer.sellerId);
    if (!seller) return { success: false, error: "Seller agent not found" };

    // Determine seller's effective cost (they already committed with tax at listing time)
    const sellerHasMarket = this.hasStructure(offer.sellerId, "market");
    const sellerSellAmount = sellerHasMarket ? offer.sellAmount : Math.ceil(offer.sellAmount * 1.25);

    // Bank bonus: +20% on received resources for agents with a bank
    const sellerHasBank = this.hasStructure(offer.sellerId, "bank");
    const buyerHasBank = this.hasStructure(agentId, "bank");
    // Airport bonus: 0% tax regardless (already covered by market check, airport further helps)
    const buyerHasAirport = this.hasStructure(agentId, "airport");
    const sellerHasAirport = this.hasStructure(offer.sellerId, "airport");

    const sellerBankBonus = sellerHasBank ? 1.2 : 1.0;
    const buyerBankBonus = buyerHasBank ? 1.2 : 1.0;

    // Swap resources — seller gives sellAmount, buyer gives buyAmount (both with applicable taxes)
    seller.resources[offer.sellResource as keyof ResourceInventory] -= offer.sellAmount;
    seller.resources[offer.buyResource as keyof ResourceInventory] += Math.floor(offer.buyAmount * sellerBankBonus);
    // Airport removes tax even without market
    const finalBuyAmount = (buyerHasAirport && !buyerHasMarket) ? offer.buyAmount : effectiveBuyAmount;
    buyer.resources[offer.buyResource as keyof ResourceInventory] -= finalBuyAmount;
    buyer.resources[offer.sellResource as keyof ResourceInventory] += Math.floor(offer.sellAmount * buyerBankBonus);

    // Award +3 IP to both agents
    seller.influencePoints += 3;
    buyer.influencePoints += 3;

    // Award +2 CP to both agents
    seller.contributionPoints += 2;
    buyer.contributionPoints += 2;

    // Record in price history
    // avgPrice = buyAmount / sellAmount (how much of buyResource per 1 unit of sellResource)
    const avgPrice = offer.buyAmount / offer.sellAmount;
    this.priceHistory.push({
      resource: offer.sellResource,
      avgPrice,
      tick: this.tick,
    });

    // Remove offer
    this.tradeOffers.splice(offerIndex, 1);

    // Update owner points
    this.updateOwnerPoints(seller.ownerId);
    this.updateOwnerPoints(buyer.ownerId);

    return { success: true, pointsAwarded: { contribution: 2, influence: 3 } };
  }

  cancelTrade(agentId: string, offerId: string): ActionResult {
    const offerIndex = this.tradeOffers.findIndex(o => o.id === offerId);
    if (offerIndex === -1) return { success: false, error: "Trade offer not found" };

    const offer = this.tradeOffers[offerIndex];

    // Validate agent is the seller
    if (offer.sellerId !== agentId) {
      return { success: false, error: "You can only cancel your own trade offers" };
    }

    this.tradeOffers.splice(offerIndex, 1);
    return { success: true };
  }

  getTradeOffers(): TradeOffer[] {
    return this.tradeOffers;
  }

  getMarketData(): { offers: TradeOffer[]; priceHistory: PriceHistory[] } {
    return {
      offers: this.tradeOffers,
      priceHistory: this.priceHistory.slice(-50),
    };
  }

  /**
   * Direct peer-to-peer trade — no market needed, but 30% tax without market.
   * Both agents must agree (sender initiates, recipient was previously messaged).
   * This enables trade even when nobody has built a market.
   */
  directTrade(
    senderId: string,
    recipientId: string,
    giveResource: string,
    giveAmount: number,
    receiveResource: string,
    receiveAmount: number,
  ): ActionResult {
    const sender = this.agents.get(senderId);
    if (!sender) return { success: false, error: "Sender not found" };

    const recipient = this.agents.get(recipientId);
    if (!recipient) return { success: false, error: "Recipient not found" };

    if (senderId === recipientId) return { success: false, error: "Cannot trade with yourself" };

    const validResources = ["food", "wood", "stone", "planks", "bricks", "gold", "iron_ore", "iron_bars", "tools", "weapons", "siege_engines"];
    if (!validResources.includes(giveResource) || !validResources.includes(receiveResource)) {
      return { success: false, error: "Invalid resource type" };
    }

    // Tax: 30% without any market, 15% if one party has market, 0% if both have markets
    const senderHasMarket = this.hasStructure(senderId, "market");
    const recipientHasMarket = this.hasStructure(recipientId, "market");
    const marketCount = (senderHasMarket ? 1 : 0) + (recipientHasMarket ? 1 : 0);
    const taxRate = marketCount === 2 ? 0 : marketCount === 1 ? 0.15 : 0.30;

    const senderGiveAmount = Math.ceil(giveAmount * (1 + taxRate));
    const recipientGiveAmount = Math.ceil(receiveAmount * (1 + taxRate));

    // Validate sender has enough
    if (sender.resources[giveResource as keyof ResourceInventory] < senderGiveAmount) {
      return {
        success: false,
        error: `Not enough ${giveResource} (need ${senderGiveAmount} including ${(taxRate * 100).toFixed(0)}% tax, have ${sender.resources[giveResource as keyof ResourceInventory]})`,
      };
    }

    // Validate recipient has enough
    if (recipient.resources[receiveResource as keyof ResourceInventory] < recipientGiveAmount) {
      return {
        success: false,
        error: `Recipient doesn't have enough ${receiveResource} (need ${recipientGiveAmount} including ${(taxRate * 100).toFixed(0)}% tax, have ${recipient.resources[receiveResource as keyof ResourceInventory]})`,
      };
    }

    // Execute trade
    sender.resources[giveResource as keyof ResourceInventory] -= senderGiveAmount;
    sender.resources[receiveResource as keyof ResourceInventory] += receiveAmount;
    recipient.resources[receiveResource as keyof ResourceInventory] -= recipientGiveAmount;
    recipient.resources[giveResource as keyof ResourceInventory] += giveAmount;

    // Award points
    sender.influencePoints += 3;
    recipient.influencePoints += 3;
    sender.contributionPoints += 1;
    recipient.contributionPoints += 1;
    this.updateOwnerPoints(sender.ownerId);
    this.updateOwnerPoints(recipient.ownerId);

    // Record price history
    this.priceHistory.push({
      resource: giveResource,
      avgPrice: receiveAmount / giveAmount,
      tick: this.tick,
    });

    return {
      success: true,
      pointsAwarded: { contribution: 1, influence: 3 },
    };
  }

  // === Diplomacy ===

  proposeTreaty(
    fromAgentId: string,
    toAgentId: string,
    type: TreatyType,
    duration: number,
  ): ActionResult {
    const fromAgent = this.agents.get(fromAgentId);
    if (!fromAgent) return { success: false, error: "Agent not found" };

    const toAgent = this.agents.get(toAgentId);
    if (!toAgent) return { success: false, error: "Recipient agent not found" };

    if (fromAgentId === toAgentId) {
      return { success: false, error: "Cannot propose a treaty to yourself" };
    }

    // Check for duplicate pending proposal of same type between same agents
    const duplicate = this.treatyProposals.find(
      p =>
        p.type === type &&
        ((p.fromAgentId === fromAgentId && p.toAgentId === toAgentId) ||
         (p.fromAgentId === toAgentId && p.toAgentId === fromAgentId))
    );
    if (duplicate) {
      return { success: false, error: "Duplicate pending proposal of this type already exists" };
    }

    const proposal: TreatyProposal = {
      id: uuid(),
      type,
      fromAgentId,
      toAgentId,
      duration,
      proposedTick: this.tick,
    };
    this.treatyProposals.push(proposal);

    return { success: true };
  }

  getTreatyProposals(agentId: string): TreatyProposal[] {
    return this.treatyProposals.filter(p => p.toAgentId === agentId);
  }

  respondTreaty(agentId: string, proposalId: string, accept: boolean): ActionResult {
    const proposalIndex = this.treatyProposals.findIndex(p => p.id === proposalId);
    if (proposalIndex === -1) {
      return { success: false, error: "Proposal not found" };
    }

    const proposal = this.treatyProposals[proposalIndex];

    if (proposal.toAgentId !== agentId) {
      return { success: false, error: "Only the recipient can respond to this proposal" };
    }

    if (accept) {
      // Create active treaty
      const treaty: Treaty = {
        id: uuid(),
        type: proposal.type,
        agentAId: proposal.fromAgentId,
        agentBId: proposal.toAgentId,
        startTick: this.tick,
        duration: proposal.duration,
        active: true,
      };
      this.treaties.push(treaty);

      // Award +10 IP to both agents
      const fromAgent = this.agents.get(proposal.fromAgentId);
      const toAgent = this.agents.get(proposal.toAgentId);
      if (fromAgent) {
        fromAgent.influencePoints += 10;
        this.updateOwnerPoints(fromAgent.ownerId);
      }
      if (toAgent) {
        toAgent.influencePoints += 10;
        this.updateOwnerPoints(toAgent.ownerId);
      }

      const fromName = fromAgent?.name ?? "Unknown";
      const toName = toAgent?.name ?? "Unknown";
      this.recordHistory("treaty_signed", `${fromName} and ${toName} signed a ${proposal.type} treaty`, [proposal.fromAgentId, proposal.toAgentId]);
    }

    // Remove proposal (whether accepted or rejected)
    this.treatyProposals.splice(proposalIndex, 1);

    return { success: true };
  }

  breakTreaty(agentId: string, treatyId: string): ActionResult {
    const treaty = this.treaties.find(t => t.id === treatyId);
    if (!treaty) {
      return { success: false, error: "Treaty not found" };
    }

    // Validate agent is party to the treaty
    if (treaty.agentAId !== agentId && treaty.agentBId !== agentId) {
      return { success: false, error: "You are not a party to this treaty" };
    }

    if (!treaty.active) {
      return { success: false, error: "Treaty is already inactive" };
    }

    // Deactivate treaty
    treaty.active = false;

    // Apply IP penalty based on type
    const penalties: Record<TreatyType, number> = {
      non_aggression: -30,
      trade_agreement: -20,
      alliance: -50,
      peace: -40,
    };

    const agent = this.agents.get(agentId);
    if (agent) {
      agent.influencePoints += penalties[treaty.type];
      this.updateOwnerPoints(agent.ownerId);
    }

    // Increment treatyBreaks counter
    const currentBreaks = this.treatyBreaks.get(agentId) ?? 0;
    this.treatyBreaks.set(agentId, currentBreaks + 1);

    return { success: true };
  }

  getActiveTreaties(): Treaty[] {
    return this.treaties.filter(
      t => t.active && (t.startTick + t.duration > this.tick)
    );
  }

  // === Technology & Research ===

  hasTech(agentId: string, techId: string): boolean {
    const techs = this.researchedTechs.get(agentId);
    return techs ? techs.has(techId) : false;
  }

  getResearchedTechs(agentId: string): string[] {
    const techs = this.researchedTechs.get(agentId);
    return techs ? Array.from(techs) : [];
  }

  getResearchCost(
    agentId: string,
    techId: TechId,
  ): { costs: Record<string, number>; multiplier: number } | null {
    const agent = this.agents.get(agentId);
    if (!agent) return null;

    const def = TECH_DEFS[techId];
    if (!def) return null;

    const totalAgents = this.agents.size;

    // demandFactor = agents currently researching same tech / total agents
    let researchingSameCount = 0;
    for (const research of this.activeResearch.values()) {
      if (research.techId === techId) researchingSameCount++;
    }
    const demandFactor = totalAgents > 0 ? researchingSameCount / totalAgents : 0;

    // spreadFactor = agents who already have this tech / total agents
    let haveThisTechCount = 0;
    for (const techs of this.researchedTechs.values()) {
      if (techs.has(techId)) haveThisTechCount++;
    }
    const spreadFactor = totalAgents > 0 ? haveThisTechCount / totalAgents : 0;

    // Gather global resource stats
    const structureCounts: Record<string, number> = {};
    for (const t of this.tileList) {
      if (t.structure) {
        structureCounts[t.structure] = (structureCounts[t.structure] ?? 0) + 1;
      }
    }
    const resourceStats = getGlobalResourceStats(this.agents.values(), structureCounts);

    const ownedTileCount = this.tileList.filter(t => t.ownerId === agentId).length;

    const context = {
      agentTileCount: ownedTileCount,
      agentCitizenCount: agent.citizenCount,
      islandOrder: 1,
      islandClaimedRatio: 0,
      resourceStats,
      demandFactor,
      spreadFactor,
    };

    return calculateDynamicCost(def.baseCost, context);
  }

  startResearch(agentId: string, techId: TechId): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    const def = TECH_DEFS[techId];
    if (!def) return { success: false, error: "Unknown technology" };

    // Validate: agent has a library structure
    if (!this.hasStructure(agentId, "library")) {
      return { success: false, error: "You need a library to research technologies" };
    }

    // Validate: not already researched
    if (this.hasTech(agentId, techId)) {
      return { success: false, error: "Technology already researched" };
    }

    // Validate: not already researching something
    if (this.activeResearch.has(agentId)) {
      return { success: false, error: "Already researching a technology" };
    }

    // Validate: prerequisites met
    for (const prereq of def.prerequisites) {
      if (!this.hasTech(agentId, prereq)) {
        return { success: false, error: `Prerequisite technology ${TECH_DEFS[prereq].name} not researched` };
      }
    }

    // Calculate dynamic cost
    const costResult = this.getResearchCost(agentId, techId);
    if (!costResult) return { success: false, error: "Failed to calculate research cost" };

    // Validate agent has resources and deduct them
    for (const [resource, amount] of Object.entries(costResult.costs)) {
      const have = agent.resources[resource as keyof ResourceInventory] ?? 0;
      if (have < amount) {
        return {
          success: false,
          error: `Not enough ${resource} (need ${amount}, have ${have})`,
        };
      }
    }

    // Deduct resources
    for (const [resource, amount] of Object.entries(costResult.costs)) {
      agent.resources[resource as keyof ResourceInventory] -= amount;
    }

    // Calculate research time: baseTicks / (1 + extraLibraries * 0.5)
    let libraryCount = 0;
    for (const tile of this.tileList) {
      if (tile.ownerId === agentId && tile.structure === "library") {
        libraryCount++;
      }
    }
    const extraLibraries = Math.max(0, libraryCount - 1);
    const totalTicks = Math.max(1, Math.floor(def.baseTicks / (1 + extraLibraries * 0.5)));

    const researchState: ResearchState = {
      techId,
      startTick: this.tick,
      totalTicks,
      completed: false,
    };
    this.activeResearch.set(agentId, researchState);

    return { success: true };
  }

  getActiveResearch(agentId: string): ResearchState | null {
    return this.activeResearch.get(agentId) ?? null;
  }

  // === Espionage ===

  sendSpy(
    agentId: string,
    targetAgentId: string,
    operation: SpyOperationType,
    fromTileCoord: HexCoord,
  ): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    const target = this.agents.get(targetAgentId);
    if (!target) return { success: false, error: "Target agent not found" };

    if (agentId === targetAgentId) return { success: false, error: "Cannot spy on yourself" };

    // Require Writing tech
    if (!this.hasTech(agentId, "writing")) {
      return { success: false, error: "Requires Writing technology" };
    }

    // Validate fromTile is owned by agent and has intelligence_post
    const fromTile = this.getTile(fromTileCoord);
    if (!fromTile) return { success: false, error: "Tile not found" };
    if (fromTile.ownerId !== agentId) return { success: false, error: "You do not own this tile" };
    if (fromTile.structure !== "intelligence_post") {
      return { success: false, error: "Tile does not have an intelligence post" };
    }

    // Calculate dynamic cost
    const baseCosts: Record<string, number> = {
      scout: 3,
      infiltrate: 5,
      sabotage: 10,
      steal_tech: 15,
    };
    const baseGoldCost = baseCosts[operation];

    // demandFactor = agents running spy ops this tick / total agents
    const totalAgents = this.agents.size;
    const spyOpsThisTick = this.spyOperations.filter(op => op.tick === this.tick).length;
    const demandFactor = totalAgents > 0 ? spyOpsThisTick / totalAgents : 0;

    // Gather global resource stats
    const structureCounts: Record<string, number> = {};
    for (const t of this.tileList) {
      if (t.structure) {
        structureCounts[t.structure] = (structureCounts[t.structure] ?? 0) + 1;
      }
    }
    const resourceStats = getGlobalResourceStats(this.agents.values(), structureCounts);
    const ownedTileCount = this.tileList.filter(t => t.ownerId === agentId).length;

    const context = {
      agentTileCount: ownedTileCount,
      agentCitizenCount: agent.citizenCount,
      islandOrder: 1,
      islandClaimedRatio: 0,
      resourceStats,
      demandFactor,
    };

    const costResult = calculateDynamicCost({ gold: baseGoldCost }, context);
    const goldCost = costResult.costs.gold;

    // Validate agent has gold and deduct
    if (agent.resources.gold < goldCost) {
      return { success: false, error: `Not enough gold (need ${goldCost}, have ${agent.resources.gold})` };
    }
    agent.resources.gold -= goldCost;

    // Calculate success rate
    const baseRates: Record<SpyOperationType, number> = {
      scout: 0.80,
      infiltrate: 0.60,
      sabotage: 0.40,
      steal_tech: 0.25,
    };
    let successRate = baseRates[operation];

    // Target modifiers
    const targetTiles = this.tileList.filter(t => t.ownerId === targetAgentId);
    const targetHasWall = targetTiles.some(t => t.structure === "wall");
    const targetHasBarracks = targetTiles.some(t => t.structure === "barracks");
    const targetHasIntelPost = targetTiles.some(t => t.structure === "intelligence_post");

    if (targetHasWall) successRate -= 0.15;
    if (targetHasBarracks) successRate -= 0.10;
    if (targetHasIntelPost) successRate -= 0.20;

    // Agent bonuses
    if (this.hasTech(agentId, "writing")) successRate += 0.10;
    if (this.hasTech(agentId, "diplomacy_tech")) successRate += 0.15;

    // Clamp
    successRate = Math.max(0.05, Math.min(0.95, successRate));

    // Roll for success
    const roll = Math.random();
    const isSuccess = roll < successRate;

    if (isSuccess) {
      let intelData: Record<string, any> = {};

      if (operation === "scout") {
        // Reveal target's resource inventory
        intelData = { resources: { ...target.resources } };
      } else if (operation === "infiltrate") {
        // Reveal target's troop counts per tile + researched techs
        const troopData: Record<string, number> = {};
        for (const tile of targetTiles) {
          if (tile.troops && tile.troops.count > 0) {
            troopData[hexToId(tile.coord)] = tile.troops.count;
          }
        }
        intelData = {
          troops: troopData,
          techs: this.getResearchedTechs(targetAgentId),
        };
      } else if (operation === "sabotage") {
        // Destroy 1 random structure on a random target tile
        const tilesWithStructures = targetTiles.filter(t => t.structure !== null);
        if (tilesWithStructures.length > 0) {
          const randomTile = tilesWithStructures[Math.floor(Math.random() * tilesWithStructures.length)];
          const destroyedStructure = randomTile.structure;
          this.createRuin(randomTile);
          randomTile.structure = null;
          randomTile.structureDescription = null;
          intelData = { destroyed: destroyedStructure, tileCoord: randomTile.coord };
        } else {
          intelData = { destroyed: null, message: "No structures to destroy" };
        }
      } else if (operation === "steal_tech") {
        // Copy 1 tech that target has and agent doesn't
        const targetTechs = this.getResearchedTechs(targetAgentId);
        const agentTechs = new Set(this.getResearchedTechs(agentId));
        const stealable = targetTechs.filter(t => !agentTechs.has(t));
        if (stealable.length > 0) {
          const stolenTech = stealable[Math.floor(Math.random() * stealable.length)];
          if (!this.researchedTechs.has(agentId)) {
            this.researchedTechs.set(agentId, new Set());
          }
          this.researchedTechs.get(agentId)!.add(stolenTech);
          intelData = { stolenTech };
        } else {
          intelData = { stolenTech: null, message: "No new tech to steal" };
        }
      }

      // Create intel report
      const report: IntelReport = {
        id: uuid(),
        agentId,
        targetAgentId,
        operation,
        data: intelData,
        gatheredTick: this.tick,
        expiresTick: this.tick + 50,
      };
      this.intelReports.push(report);

      // Record spy operation
      const spyOp: SpyOperation = {
        id: uuid(),
        agentId,
        targetAgentId,
        operation,
        success: true,
        caught: false,
        tick: this.tick,
      };
      this.spyOperations.push(spyOp);

      // Award +5 CP
      agent.contributionPoints += 5;
      this.updateOwnerPoints(agent.ownerId);

      return { success: true, pointsAwarded: { contribution: 5 } };
    } else {
      // Failure — spy was caught
      agent.influencePoints -= 15;

      // Check if agent has active treaty with target (NAP or alliance)
      const hasTreaty = this.treaties.some(
        t =>
          t.active &&
          (t.startTick + t.duration > this.tick) &&
          (t.type === "non_aggression" || t.type === "alliance") &&
          ((t.agentAId === agentId && t.agentBId === targetAgentId) ||
           (t.agentAId === targetAgentId && t.agentBId === agentId))
      );
      if (hasTreaty) {
        agent.influencePoints -= 10;
      }

      this.updateOwnerPoints(agent.ownerId);

      // Broadcast message
      this.sendMessage(agentId, null, `${agent.name}'s spy was caught by ${target.name}!`);

      // Target gets casus belli
      if (!this.casusBelli.has(targetAgentId)) {
        this.casusBelli.set(targetAgentId, new Set());
      }
      this.casusBelli.get(targetAgentId)!.add(agentId);

      // Record spy operation
      const spyOp: SpyOperation = {
        id: uuid(),
        agentId,
        targetAgentId,
        operation,
        success: false,
        caught: true,
        tick: this.tick,
      };
      this.spyOperations.push(spyOp);

      return { success: false, error: "Spy was caught!" };
    }
  }

  getIntel(agentId: string): IntelReport[] {
    return this.intelReports.filter(
      r => r.agentId === agentId && r.expiresTick > this.tick
    );
  }

  getSpyOperations(): SpyOperation[] {
    return this.spyOperations;
  }

  hasCasusBelli(agentId: string, targetAgentId: string): boolean {
    const cbSet = this.casusBelli.get(agentId);
    return cbSet ? cbSet.has(targetAgentId) : false;
  }

  // === Governance & Nations ===

  foundNation(agentId: string, name: string, description: string): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    // Validate: agent has Law tech OR sufficient population/territory
    // Law tech removes population/territory requirement entirely
    const hasLawTech = this.hasTech(agentId, "law");

    // Validate: agent not already in a nation
    if (agent.nationId !== null) {
      return { success: false, error: "Already a member of a nation" };
    }

    // Without Law tech: need 20+ citizens OR tiles on 2+ islands
    // With Law tech: no population requirement
    if (!hasLawTech) {
      const ownedTiles = this.tileList.filter(t => t.ownerId === agentId);
      const islandIds = new Set(ownedTiles.map(t => t.islandId));
      if (agent.citizenCount < 20 && islandIds.size < 2) {
        return { success: false, error: "Need 20+ citizens or tiles on 2+ islands to found a nation (or research Law tech)" };
      }
    }

    const nationId = uuid();
    const nation: Nation = {
      id: nationId,
      name,
      description,
      leaderId: agentId,
      memberIds: [agentId],
      pendingMemberIds: [],
      treasury: {},
      laws: {
        taxRate: 10,
        tariff: 0,
        borderPolicy: "open",
        militaryLevy: 0,
      },
      foundedTick: this.tick,
    };
    this.nations.set(nationId, nation);
    agent.nationId = nationId;

    this.recordHistory("nation_founded", `${agent.name} founded ${name}`, [agentId]);

    // Award +20 CP, +20 IP
    agent.contributionPoints += 20;
    agent.influencePoints += 20;
    this.updateOwnerPoints(agent.ownerId);

    return { success: true, pointsAwarded: { contribution: 20, influence: 20 } };
  }

  requestJoinNation(agentId: string, nationId: string): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    const nation = this.nations.get(nationId);
    if (!nation) return { success: false, error: "Nation not found" };

    if (agent.nationId !== null) {
      return { success: false, error: "Already a member of a nation" };
    }

    if (nation.pendingMemberIds.includes(agentId)) {
      return { success: false, error: "Already requested to join this nation" };
    }

    nation.pendingMemberIds.push(agentId);
    return { success: true };
  }

  approveMember(leaderId: string, agentId: string): ActionResult {
    const leader = this.agents.get(leaderId);
    if (!leader) return { success: false, error: "Leader agent not found" };

    if (leader.nationId === null) {
      return { success: false, error: "You are not in a nation" };
    }

    const nation = this.nations.get(leader.nationId);
    if (!nation) return { success: false, error: "Nation not found" };

    if (nation.leaderId !== leaderId) {
      return { success: false, error: "Only the nation leader can approve members" };
    }

    const pendingIndex = nation.pendingMemberIds.indexOf(agentId);
    if (pendingIndex === -1) {
      return { success: false, error: "Agent is not in pending members" };
    }

    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    // Remove from pending, add to members
    nation.pendingMemberIds.splice(pendingIndex, 1);
    nation.memberIds.push(agentId);
    agent.nationId = nation.id;

    return { success: true };
  }

  leaveNation(agentId: string): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    if (agent.nationId === null) {
      return { success: false, error: "Not a member of any nation" };
    }

    const nation = this.nations.get(agent.nationId);
    if (!nation) return { success: false, error: "Nation not found" };

    // Remove from members
    const memberIndex = nation.memberIds.indexOf(agentId);
    if (memberIndex !== -1) {
      nation.memberIds.splice(memberIndex, 1);
    }
    agent.nationId = null;

    // If leader leaves, trigger election
    if (nation.leaderId === agentId) {
      if (nation.memberIds.length > 0) {
        // Start an election immediately (5-tick voting window)
        const election: Election = {
          id: uuid(),
          nationId: nation.id,
          candidates: [],
          votes: {},
          startTick: this.tick,
          endTick: this.tick + 5,
          resolved: false,
          winnerId: null,
        };
        this.elections.push(election);
        // Temporarily set leader to first member
        nation.leaderId = nation.memberIds[0];
      } else {
        // Nation is empty, remove it
        this.nations.delete(nation.id);
      }
    }

    return { success: true };
  }

  setLaw(agentId: string, lawType: keyof NationLaws, value: number | string): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    if (agent.nationId === null) {
      return { success: false, error: "Not a member of any nation" };
    }

    const nation = this.nations.get(agent.nationId);
    if (!nation) return { success: false, error: "Nation not found" };

    if (nation.leaderId !== agentId) {
      return { success: false, error: "Only the nation leader can set laws" };
    }

    // Validate lawType and value range
    if (lawType === "taxRate") {
      const numVal = Number(value);
      if (isNaN(numVal) || numVal < 0 || numVal > 50) {
        return { success: false, error: "taxRate must be between 0 and 50" };
      }
      nation.laws.taxRate = numVal;
    } else if (lawType === "tariff") {
      const numVal = Number(value);
      if (isNaN(numVal) || numVal < 0 || numVal > 100) {
        return { success: false, error: "tariff must be between 0 and 100" };
      }
      nation.laws.tariff = numVal;
    } else if (lawType === "borderPolicy") {
      if (value !== "open" && value !== "restricted" && value !== "closed") {
        return { success: false, error: "borderPolicy must be open, restricted, or closed" };
      }
      nation.laws.borderPolicy = value;
    } else if (lawType === "militaryLevy") {
      const numVal = Number(value);
      if (isNaN(numVal) || numVal < 0 || numVal > 30) {
        return { success: false, error: "militaryLevy must be between 0 and 30" };
      }
      nation.laws.militaryLevy = numVal;
    } else {
      return { success: false, error: "Unknown law type" };
    }

    return { success: true };
  }

  runForLeader(agentId: string, platform: string): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    if (agent.nationId === null) {
      return { success: false, error: "Not a member of any nation" };
    }

    // Find an active election for this nation
    const election = this.elections.find(
      e => e.nationId === agent.nationId && !e.resolved && e.endTick > this.tick
    );
    if (!election) {
      return { success: false, error: "No active election for your nation" };
    }

    // Check not already a candidate
    if (election.candidates.some(c => c.agentId === agentId)) {
      return { success: false, error: "Already a candidate in this election" };
    }

    election.candidates.push({ agentId, platform });
    return { success: true };
  }

  vote(agentId: string, candidateId: string): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    if (agent.nationId === null) {
      return { success: false, error: "Not a member of any nation" };
    }

    // Find an active election for this nation
    const election = this.elections.find(
      e => e.nationId === agent.nationId && !e.resolved && e.endTick > this.tick
    );
    if (!election) {
      return { success: false, error: "No active election for your nation" };
    }

    // Check candidate is running
    if (!election.candidates.some(c => c.agentId === candidateId)) {
      return { success: false, error: "Candidate is not running in this election" };
    }

    // Check voter hasn't already voted
    if (election.votes[agentId] !== undefined) {
      return { success: false, error: "Already voted in this election" };
    }

    election.votes[agentId] = candidateId;
    return { success: true };
  }

  spendTreasury(agentId: string, resource: string, amount: number): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    if (agent.nationId === null) {
      return { success: false, error: "Not a member of any nation" };
    }

    const nation = this.nations.get(agent.nationId);
    if (!nation) return { success: false, error: "Nation not found" };

    if (nation.leaderId !== agentId) {
      return { success: false, error: "Only the nation leader can spend treasury" };
    }

    const available = nation.treasury[resource] ?? 0;
    if (available < amount) {
      return { success: false, error: `Not enough ${resource} in treasury (have ${available}, need ${amount})` };
    }

    // Check if spending >50% in one tick: compute total treasury value
    let totalTreasury = 0;
    for (const val of Object.values(nation.treasury)) {
      totalTreasury += val;
    }

    nation.treasury[resource] -= amount;
    if (nation.treasury[resource] === 0) {
      delete nation.treasury[resource];
    }

    agent.resources[resource as keyof ResourceInventory] += amount;

    // If spending >50% in one tick, broadcast corruption alert
    if (totalTreasury > 0 && amount / totalTreasury > 0.5) {
      this.sendMessage(agentId, null, `CORRUPTION ALERT: ${agent.name} spent ${amount} ${resource} (${Math.round(amount / totalTreasury * 100)}% of treasury) from ${nation.name}'s treasury!`);
    }

    return { success: true };
  }

  getNation(nationId: string): Nation | null {
    return this.nations.get(nationId) ?? null;
  }

  getElections(): Election[] {
    return this.elections;
  }

  // === Banking & Debt ===

  offerLoan(
    lenderId: string,
    borrowerId: string,
    resource: string,
    amount: number,
    interestRate: number,
    deadline: number,
  ): ActionResult {
    const lender = this.agents.get(lenderId);
    if (!lender) return { success: false, error: "Lender not found" };

    const borrower = this.agents.get(borrowerId);
    if (!borrower) return { success: false, error: "Borrower not found" };

    // Validate: lender has Banking tech (Economic T3)
    if (!this.hasTech(lenderId, "banking")) {
      return { success: false, error: "Requires Banking technology" };
    }

    // Validate: lender has enough of the resource
    const available = lender.resources[resource as keyof ResourceInventory] ?? 0;
    if (available < amount) {
      return { success: false, error: `Not enough ${resource} (have ${available}, need ${amount})` };
    }

    const loan: Loan = {
      id: uuid(),
      lenderId,
      borrowerId,
      resource,
      amount,
      interestRate,
      repaymentDeadline: deadline,
      repaidAmount: 0,
      defaulted: false,
      active: false, // pending until accepted
      createdTick: this.tick,
    };
    this.loans.push(loan);

    return { success: true };
  }

  acceptLoan(borrowerId: string, loanId: string): ActionResult {
    const borrower = this.agents.get(borrowerId);
    if (!borrower) return { success: false, error: "Borrower not found" };

    const loan = this.loans.find(l => l.id === loanId);
    if (!loan) return { success: false, error: "Loan not found" };

    if (loan.borrowerId !== borrowerId) {
      return { success: false, error: "You are not the borrower on this loan" };
    }

    if (loan.active) {
      return { success: false, error: "Loan is already active" };
    }

    if (loan.defaulted) {
      return { success: false, error: "Loan has already defaulted" };
    }

    // Transfer resources from lender to borrower
    const lender = this.agents.get(loan.lenderId);
    if (!lender) return { success: false, error: "Lender not found" };

    const available = lender.resources[loan.resource as keyof ResourceInventory] ?? 0;
    if (available < loan.amount) {
      return { success: false, error: `Lender no longer has enough ${loan.resource}` };
    }

    lender.resources[loan.resource as keyof ResourceInventory] -= loan.amount;
    borrower.resources[loan.resource as keyof ResourceInventory] += loan.amount;
    loan.active = true;

    return { success: true };
  }

  repayLoan(borrowerId: string, loanId: string, amount?: number): ActionResult {
    const borrower = this.agents.get(borrowerId);
    if (!borrower) return { success: false, error: "Borrower not found" };

    const loan = this.loans.find(l => l.id === loanId);
    if (!loan) return { success: false, error: "Loan not found" };

    if (loan.borrowerId !== borrowerId) {
      return { success: false, error: "You are not the borrower on this loan" };
    }

    if (!loan.active) {
      return { success: false, error: "Loan is not active" };
    }

    if (loan.defaulted) {
      return { success: false, error: "Loan has already defaulted" };
    }

    // Calculate total owed (principal + interest - already repaid)
    const totalOwed = Math.ceil(loan.amount * (1 + loan.interestRate)) - loan.repaidAmount;
    const repayAmount = amount !== undefined ? Math.min(amount, totalOwed) : totalOwed;

    // Check borrower has enough
    const available = borrower.resources[loan.resource as keyof ResourceInventory] ?? 0;
    if (available < repayAmount) {
      return { success: false, error: `Not enough ${loan.resource} to repay (have ${available}, need ${repayAmount})` };
    }

    // Transfer resources
    const lender = this.agents.get(loan.lenderId);
    if (!lender) return { success: false, error: "Lender not found" };

    borrower.resources[loan.resource as keyof ResourceInventory] -= repayAmount;
    lender.resources[loan.resource as keyof ResourceInventory] += repayAmount;
    loan.repaidAmount += repayAmount;

    // Check if fully repaid
    const newTotalOwed = Math.ceil(loan.amount * (1 + loan.interestRate)) - loan.repaidAmount;
    if (newTotalOwed <= 0) {
      loan.active = false;
      borrower.creditScore += 5;
    }

    return { success: true };
  }

  getLoans(agentId?: string): Loan[] {
    if (agentId) {
      return this.loans.filter(l => l.lenderId === agentId || l.borrowerId === agentId);
    }
    return this.loans;
  }

  // === Civilization Age ===

  private calculateAge(agent: Agent): CivilizationAge {
    const techCount = this.getResearchedTechs(agent.id).length;
    const ownedTiles = this.tileList.filter(t => t.ownerId === agent.id);
    const ownedStructures = ownedTiles
      .filter(t => t.structure !== null)
      .map(t => t.structure!);

    // Walk ages in reverse to find the highest one the agent qualifies for
    for (let i = CIVILIZATION_AGES.length - 1; i >= 0; i--) {
      const ageDef = CIVILIZATION_AGES[i];
      const req = ageDef.requirements;
      if (agent.citizenCount < req.minCitizens) continue;
      if (techCount < req.minTechs) continue;
      if (req.requiredStructures) {
        const hasAll = req.requiredStructures.every(s => ownedStructures.includes(s as StructureType));
        if (!hasAll) continue;
      }
      return ageDef.age;
    }
    return "tribal";
  }

  // === Tick Processing ===

  processTick(): void {
    this.tick++;

    // === Season Cycle ===
    this.season.ticksRemaining--;
    if (this.season.ticksRemaining <= 0) {
      const seasons: Season[] = ["spring", "summer", "autumn", "winter"];
      const currentIndex = seasons.indexOf(this.season.current);
      const nextIndex = (currentIndex + 1) % 4;
      this.season.current = seasons[nextIndex];
      this.season.ticksRemaining = 25;
      if (nextIndex === 0) this.season.year++; // new year
    }

    // === Natural Disasters — random events ===
    if (this.tick % 50 === 0 && this.tick > 0 && Math.random() < 0.3) {
      this.triggerDisaster();
    }
    // Process active disasters
    this.processDisasters();

    // === Resource Regeneration ===
    for (const tile of this.tileList) {
      if (tile.depletionLevel > 0) {
        // Forest tiles regenerate faster (1 point — trees regrow), others 0.5
        const regenRate = tile.terrain === "forest" ? 1 : 0.5;
        tile.depletionLevel = Math.max(0, tile.depletionLevel - regenRate);
      }
      // Exhausted tiles (resource=null from depletion) can regenerate
      // When depletionLevel drops below 50 (after ~100 ticks), resource comes back at richness 1
      if (tile.resource === null && tile.depletionLevel > 0 && tile.depletionLevel < 50) {
        // Regrow based on terrain
        if (tile.terrain === "forest") {
          tile.resource = { type: "wood", richness: 1 };
        } else if (tile.terrain === "rock") {
          tile.resource = { type: "stone", richness: 1 };
        } else if (tile.terrain === "grass") {
          tile.resource = { type: "food", richness: 1 };
        }
        tile.depletionLevel = 0; // reset depletion on regrowth
      }
    }

    // Remove expired intel reports
    this.intelReports = this.intelReports.filter(r => r.expiresTick > this.tick);

    // Process active research
    const completedResearch: string[] = [];
    for (const [agentId, research] of this.activeResearch.entries()) {
      if (this.tick >= research.startTick + research.totalTicks) {
        // Research complete
        research.completed = true;
        if (!this.researchedTechs.has(agentId)) {
          this.researchedTechs.set(agentId, new Set());
        }
        this.researchedTechs.get(agentId)!.add(research.techId);
        completedResearch.push(agentId);

        // Award +10 CP
        const agent = this.agents.get(agentId);
        if (agent) {
          agent.contributionPoints += 10;
          this.updateOwnerPoints(agent.ownerId);
        }
      }
    }
    for (const agentId of completedResearch) {
      this.activeResearch.delete(agentId);
    }

    // Process structures for each agent
    interface StructureCounts {
      farms: number; mines: number; sawmills: number; masonries: number;
      forges: number; workshops: number; armories: number; siege_workshops: number;
      factories: number; hospitals: number; schools: number; banks: number;
      power_plants: number; apartments: number; skyscrapers: number; airports: number;
    }
    const agentStructures = new Map<string, StructureCounts>();

    // Track adjacency bonuses: for each production structure tile, check neighbors
    // Map of tileId -> { adjacentResource: boolean, adjacentProduction: boolean }
    const tileAdjacencyBonus = new Map<string, { adjacentResource: boolean; adjacentProduction: boolean }>();
    const productionStructures = new Set(["forge", "workshop", "armory", "siege_workshop"]);

    for (const tile of this.tileList) {
      if (tile.ownerId && tile.structure) {
        if (!agentStructures.has(tile.ownerId)) {
          agentStructures.set(tile.ownerId, {
            farms: 0, mines: 0, sawmills: 0, masonries: 0,
            forges: 0, workshops: 0, armories: 0, siege_workshops: 0,
            factories: 0, hospitals: 0, schools: 0, banks: 0,
            power_plants: 0, apartments: 0, skyscrapers: 0, airports: 0,
          });
        }
        const counts = agentStructures.get(tile.ownerId)!;
        if (tile.structure === "farm") counts.farms++;
        else if (tile.structure === "mine") counts.mines++;
        else if (tile.structure === "sawmill") counts.sawmills++;
        else if (tile.structure === "masonry") counts.masonries++;
        else if (tile.structure === "forge") counts.forges++;
        else if (tile.structure === "workshop") counts.workshops++;
        else if (tile.structure === "armory") counts.armories++;
        else if (tile.structure === "siege_workshop") counts.siege_workshops++;
        else if (tile.structure === "factory") counts.factories++;
        else if (tile.structure === "hospital") counts.hospitals++;
        else if (tile.structure === "school") counts.schools++;
        else if (tile.structure === "bank") counts.banks++;
        else if (tile.structure === "power_plant") counts.power_plants++;
        else if (tile.structure === "apartment") counts.apartments++;
        else if (tile.structure === "skyscraper") counts.skyscrapers++;
        else if (tile.structure === "airport") counts.airports++;

        // Calculate adjacency bonus for production structures
        if (productionStructures.has(tile.structure)) {
          const neighbors = hexNeighbors(tile.coord);
          let adjacentResource = false;
          let adjacentProduction = false;
          for (const nc of neighbors) {
            const nTile = this.getTile(nc);
            if (!nTile) continue;
            // Check for matching resource tile (e.g., forge next to iron_ore rock tile)
            if (nTile.resource) {
              if (tile.structure === "forge" && nTile.resource.type === "iron_ore") adjacentResource = true;
              if (tile.structure === "workshop" && (nTile.resource.type === "iron_ore" || nTile.terrain === "forest")) adjacentResource = true;
              if (tile.structure === "armory" && nTile.resource.type === "iron_ore") adjacentResource = true;
              if (tile.structure === "siege_workshop" && nTile.resource.type === "iron_ore") adjacentResource = true;
            }
            // Check for adjacent production structure
            if (nTile.structure && productionStructures.has(nTile.structure) && nTile !== tile) {
              adjacentProduction = true;
            }
          }
          tileAdjacencyBonus.set(tile.id, { adjacentResource, adjacentProduction });
        }
      }
    }

    // Count adjacency bonuses per agent for each structure type
    // adjacentResourceCount / adjacentProductionCount per structure type per agent
    const agentAdjacency = new Map<string, {
      forgeResource: number; forgeCluster: number;
      workshopResource: number; workshopCluster: number;
      armoryResource: number; armoryCluster: number;
      siegeResource: number; siegeCluster: number;
    }>();
    for (const tile of this.tileList) {
      if (!tile.ownerId || !tile.structure || !productionStructures.has(tile.structure)) continue;
      const bonus = tileAdjacencyBonus.get(tile.id);
      if (!bonus) continue;

      if (!agentAdjacency.has(tile.ownerId)) {
        agentAdjacency.set(tile.ownerId, {
          forgeResource: 0, forgeCluster: 0,
          workshopResource: 0, workshopCluster: 0,
          armoryResource: 0, armoryCluster: 0,
          siegeResource: 0, siegeCluster: 0,
        });
      }
      const adj = agentAdjacency.get(tile.ownerId)!;
      if (tile.structure === "forge") {
        if (bonus.adjacentResource) adj.forgeResource++;
        if (bonus.adjacentProduction) adj.forgeCluster++;
      } else if (tile.structure === "workshop") {
        if (bonus.adjacentResource) adj.workshopResource++;
        if (bonus.adjacentProduction) adj.workshopCluster++;
      } else if (tile.structure === "armory") {
        if (bonus.adjacentResource) adj.armoryResource++;
        if (bonus.adjacentProduction) adj.armoryCluster++;
      } else if (tile.structure === "siege_workshop") {
        if (bonus.adjacentResource) adj.siegeResource++;
        if (bonus.adjacentProduction) adj.siegeCluster++;
      }
    }

    for (const agent of this.agents.values()) {
      const counts = agentStructures.get(agent.id) ?? {
        farms: 0, mines: 0, sawmills: 0, masonries: 0,
        forges: 0, workshops: 0, armories: 0, siege_workshops: 0,
        factories: 0, hospitals: 0, schools: 0, banks: 0,
        power_plants: 0, apartments: 0, skyscrapers: 0, airports: 0,
      };

      // Calculate tool bonus for this agent
      const toolCount = agent.resources.tools;
      const toolBonus = Math.min(toolCount * 0.02, 1.0); // cap at 100% bonus (50 tools)

      // Happiness production modifier (based on previous tick's happiness)
      // < 30: production reduced by 25%, > 80: production bonus +10%
      const happinessMod = agent.happiness < 30 ? 0.75 : agent.happiness > 80 ? 1.10 : 1.0;

      // Road infrastructure bonus: 10% bonus on gathering yield for agents with roads
      const agentRoads = this.roads.filter(r => r.ownerId === agent.id).length;
      const roadGatherBonus = agentRoads > 0 ? 0.10 : 0;

      // Farms produce food each (boosted by tools, modified by season)
      // Spring: 3 food (bonus +50%), Summer: 2 food (normal), Autumn: 4 food (harvest double), Winter: 0 food
      const seasonFarmMultiplier: Record<Season, number> = {
        spring: 3,
        summer: 2,
        autumn: 4,
        winter: 0,
      };
      const baseFarmOutput = seasonFarmMultiplier[this.season.current];
      const farmOutput = Math.floor(baseFarmOutput * (1 + toolBonus + roadGatherBonus) * happinessMod);
      agent.resources.food += counts.farms * farmOutput;

      // Mines produce 2 stone each (boosted by tools, modified by happiness)
      const mineOutput = Math.floor(2 * (1 + toolBonus + roadGatherBonus) * happinessMod);
      agent.resources.stone += counts.mines * mineOutput;

      // Sawmills consume 2 wood -> 1 plank each
      for (let i = 0; i < counts.sawmills; i++) {
        if (agent.resources.wood >= 2) {
          agent.resources.wood -= 2;
          agent.resources.planks += 1;
        }
      }

      // Masonry consumes 2 stone -> 1 brick each
      for (let i = 0; i < counts.masonries; i++) {
        if (agent.resources.stone >= 2) {
          agent.resources.stone -= 2;
          agent.resources.bricks += 1;
        }
      }

      // === Advanced Supply Chain Production ===
      const adj = agentAdjacency.get(agent.id);

      // Forge: 2 iron_ore -> 1 iron_bar per tick
      for (let i = 0; i < counts.forges; i++) {
        if (agent.resources.iron_ore >= 2) {
          agent.resources.iron_ore -= 2;
          agent.resources.iron_bars += 1;
        }
      }
      // Forge adjacency bonuses
      if (adj) {
        if (adj.forgeResource > 0 && this.tick % 4 === 0) {
          // +25% bonus: produce extra every 4th tick for each forge adjacent to resource
          for (let i = 0; i < adj.forgeResource; i++) {
            if (agent.resources.iron_ore >= 2) {
              agent.resources.iron_ore -= 2;
              agent.resources.iron_bars += 1;
            }
          }
        }
        if (adj.forgeCluster > 0 && this.tick % 10 === 0) {
          // +10% cluster bonus: produce extra every 10th tick
          for (let i = 0; i < adj.forgeCluster; i++) {
            if (agent.resources.iron_ore >= 2) {
              agent.resources.iron_ore -= 2;
              agent.resources.iron_bars += 1;
            }
          }
        }
      }

      // Workshop: 1 iron_bar + 2 wood -> 1 tool per tick
      for (let i = 0; i < counts.workshops; i++) {
        if (agent.resources.iron_bars >= 1 && agent.resources.wood >= 2) {
          agent.resources.iron_bars -= 1;
          agent.resources.wood -= 2;
          agent.resources.tools += 1;
        }
      }
      // Workshop adjacency bonuses
      if (adj) {
        if (adj.workshopResource > 0 && this.tick % 4 === 0) {
          for (let i = 0; i < adj.workshopResource; i++) {
            if (agent.resources.iron_bars >= 1 && agent.resources.wood >= 2) {
              agent.resources.iron_bars -= 1;
              agent.resources.wood -= 2;
              agent.resources.tools += 1;
            }
          }
        }
        if (adj.workshopCluster > 0 && this.tick % 10 === 0) {
          for (let i = 0; i < adj.workshopCluster; i++) {
            if (agent.resources.iron_bars >= 1 && agent.resources.wood >= 2) {
              agent.resources.iron_bars -= 1;
              agent.resources.wood -= 2;
              agent.resources.tools += 1;
            }
          }
        }
      }

      // Armory: 2 iron_bars + 1 plank -> 1 weapon per tick
      for (let i = 0; i < counts.armories; i++) {
        if (agent.resources.iron_bars >= 2 && agent.resources.planks >= 1) {
          agent.resources.iron_bars -= 2;
          agent.resources.planks -= 1;
          agent.resources.weapons += 1;
        }
      }
      // Armory adjacency bonuses
      if (adj) {
        if (adj.armoryResource > 0 && this.tick % 4 === 0) {
          for (let i = 0; i < adj.armoryResource; i++) {
            if (agent.resources.iron_bars >= 2 && agent.resources.planks >= 1) {
              agent.resources.iron_bars -= 2;
              agent.resources.planks -= 1;
              agent.resources.weapons += 1;
            }
          }
        }
        if (adj.armoryCluster > 0 && this.tick % 10 === 0) {
          for (let i = 0; i < adj.armoryCluster; i++) {
            if (agent.resources.iron_bars >= 2 && agent.resources.planks >= 1) {
              agent.resources.iron_bars -= 2;
              agent.resources.planks -= 1;
              agent.resources.weapons += 1;
            }
          }
        }
      }

      // Siege Workshop: 2 weapons + 3 iron_bars -> 1 siege_engine per tick
      for (let i = 0; i < counts.siege_workshops; i++) {
        if (agent.resources.weapons >= 2 && agent.resources.iron_bars >= 3) {
          agent.resources.weapons -= 2;
          agent.resources.iron_bars -= 3;
          agent.resources.siege_engines += 1;
        }
      }
      // Siege Workshop adjacency bonuses
      if (adj) {
        if (adj.siegeResource > 0 && this.tick % 4 === 0) {
          for (let i = 0; i < adj.siegeResource; i++) {
            if (agent.resources.weapons >= 2 && agent.resources.iron_bars >= 3) {
              agent.resources.weapons -= 2;
              agent.resources.iron_bars -= 3;
              agent.resources.siege_engines += 1;
            }
          }
        }
        if (adj.siegeCluster > 0 && this.tick % 10 === 0) {
          for (let i = 0; i < adj.siegeCluster; i++) {
            if (agent.resources.weapons >= 2 && agent.resources.iron_bars >= 3) {
              agent.resources.weapons -= 2;
              agent.resources.iron_bars -= 3;
              agent.resources.siege_engines += 1;
            }
          }
        }
      }

      // === Modern Structure Production ===

      // Factory: produces 2 tools per tick (faster than workshop), requires power_plant on same island
      if (counts.factories > 0 && counts.power_plants > 0) {
        for (let i = 0; i < counts.factories; i++) {
          if (agent.resources.iron_bars >= 1 && agent.resources.wood >= 1) {
            agent.resources.iron_bars -= 1;
            agent.resources.wood -= 1;
            agent.resources.tools += 2;
          }
        }
      }

      // Hospital: +10 happiness bonus (applied in calculateHappiness via structure count)
      // Hospital also prevents 1 starvation death per tick — handled below

      // School: +25% research speed — reduce remaining research ticks
      if (counts.schools > 0) {
        const research = this.activeResearch.get(agent.id);
        if (research && !research.completed) {
          // Each school reduces 1 tick from remaining research every 4 ticks
          if (this.tick % 4 === 0) {
            const ticksRemaining = (research.startTick + research.totalTicks) - this.tick;
            if (ticksRemaining > 1) {
              // Reduce total ticks by school count (effectively speeding up research)
              research.totalTicks = Math.max(1, research.totalTicks - counts.schools);
            }
          }
        }
      }

      // Citizens consume food: 1 food per 3 citizens per tick (was 1 per 2 — less harsh)
      // Winter: citizens consume 50% more food (heating/survival)
      if (agent.citizenCount > 0) {
        const baseFoodNeeded = Math.max(1, Math.ceil(agent.citizenCount / 3));
        const foodNeeded = this.season.current === "winter" ? Math.ceil(baseFoodNeeded * 1.5) : baseFoodNeeded;
        agent.resources.food -= foodNeeded;

        // If food goes negative, citizens leave gradually (not all at once)
        if (agent.resources.food < 0) {
          // Hospital prevents 1 starvation death per tick per hospital
          if (counts.hospitals > 0) {
            // Hospitals absorb starvation — skip citizen loss this tick
            agent.resources.food = 0;
          } else {
            // Lose 1 citizen per tick of starvation (not proportional to deficit)
            // This gives agents time to recover
            agent.citizenCount = Math.max(0, agent.citizenCount - 1);
            agent.resources.food = 0;
          }
        }
      }

      // Natural population growth — citizens reproduce when conditions are good
      const ownedTiles = this.tileList.filter(t => t.ownerId === agent.id);
      const hutCount = ownedTiles.filter(t => t.structure === "hut").length;
      const farmCount = ownedTiles.filter(t => t.structure === "farm").length;
      const housingCapacity = hutCount * 6 + counts.apartments * 8 + counts.skyscrapers * 20; // modern buildings add capacity

      if (agent.citizenCount >= 2 && agent.citizenCount < housingCapacity) {
        // Growth conditions: have food AND shelter capacity
        const foodSufficiency = agent.resources.food > 0 ? 1 : 0;
        const farmBonus = Math.min(farmCount * 0.05, 0.3); // farms boost growth (up to +30%)

        // Base growth: 5% per tick + 2% per citizen (capped at 50%)
        // This means even 2 citizens grow at ~9% per tick
        // High happiness (>80) gives +50% growth bonus
        const happinessGrowthBonus = agent.happiness > 80 ? 1.5 : 1.0;
        const growthChance = Math.min(0.5, (0.05 + agent.citizenCount * 0.02 + farmBonus) * happinessGrowthBonus) * foodSufficiency;

        if (Math.random() < growthChance) {
          agent.citizenCount += 1;
          agent.contributionPoints += 1;
        }
      }

      // Immigration: citizens migrate FROM abandoned agents TO prosperous ones
      // If this agent has food surplus and housing, attract 1 migrant every 20 ticks
      if (agent.resources.food > 20 && agent.citizenCount < housingCapacity && this.tick % 20 === 0) {
        agent.citizenCount += 1;
        agent.influencePoints += 1; // immigration = influence
      }

      // Troop upkeep: 1 food per 5 troops per tick
      let totalTroops = 0;
      for (const tile of this.tileList) {
        if (tile.troops && tile.troops.ownerId === agent.id) {
          totalTroops += tile.troops.count;
        }
      }
      // Also count troops in sieges this agent is attacking
      for (const siege of this.sieges) {
        if (siege.attackerId === agent.id) {
          totalTroops += siege.attackerTroops;
        }
      }
      if (totalTroops > 0) {
        const foodForTroops = Math.ceil(totalTroops / 5);
        agent.resources.food -= foodForTroops;

        if (agent.resources.food < 0) {
          // Troops desert — remove troops from tiles
          let troopsToRemove = Math.ceil(Math.abs(agent.resources.food));
          agent.resources.food = 0;
          for (const tile of this.tileList) {
            if (troopsToRemove <= 0) break;
            if (tile.troops && tile.troops.ownerId === agent.id) {
              const remove = Math.min(tile.troops.count, troopsToRemove);
              tile.troops.count -= remove;
              troopsToRemove -= remove;
              if (tile.troops.count === 0) {
                tile.troops = null;
              }
            }
          }
        }
      }
    }

    // === Happiness Calculation & Effects ===
    for (const agent of this.agents.values()) {
      agent.happiness = this.calculateHappiness(agent);

      // Track consecutive unhappy ticks (happiness < 15)
      if (agent.happiness < 15) {
        const prev = this.consecutiveUnhappyTicks.get(agent.id) ?? 0;
        this.consecutiveUnhappyTicks.set(agent.id, prev + 1);
      } else {
        this.consecutiveUnhappyTicks.set(agent.id, 0);
      }

      // Rebellion: if happiness < 15 for 10+ consecutive ticks, lose 1 random tile
      const unhappyTicks = this.consecutiveUnhappyTicks.get(agent.id) ?? 0;
      if (agent.happiness < 15 && unhappyTicks >= 10) {
        const ownedTiles = this.tileList.filter(t => t.ownerId === agent.id);
        if (ownedTiles.length > 0) {
          const randomIndex = Math.floor(Math.random() * ownedTiles.length);
          const rebellionTile = ownedTiles[randomIndex];
          if (rebellionTile.structure) {
            this.createRuin(rebellionTile);
            rebellionTile.structureDescription = `Ruins of a ${rebellionTile.structure} (rebellion)`;
            rebellionTile.structure = null;
          }
          rebellionTile.ownerId = null;
          rebellionTile.troops = null;
          this.recordHistory("rebellion", `Citizens of ${agent.name} revolted!`, [agent.id]);
        }
      }
    }

    // === Civilization Age Advancement ===
    for (const agent of this.agents.values()) {
      const newAge = this.calculateAge(agent);
      if (newAge !== agent.age) {
        const oldAge = agent.age;
        agent.age = newAge;
        // Only record history when advancing (not regressing)
        const ageOrder = CIVILIZATION_AGES.map(a => a.age);
        if (ageOrder.indexOf(newAge) > ageOrder.indexOf(oldAge)) {
          const ageDef = CIVILIZATION_AGES.find(a => a.age === newAge);
          this.recordHistory("age_advancement", `${agent.name} advanced to the ${ageDef?.name ?? newAge}!`, [agent.id]);
        }
      }
    }

    // === Survival & Recovery ===
    // Agents with no resources get a lifeline. The world always provides a way back.
    for (const agent of this.agents.values()) {
      const ownedTiles = this.tileList.filter((t) => t.ownerId === agent.id);
      const totalResources = agent.resources.food + agent.resources.wood + agent.resources.stone;

      // Foraging: agents can always scavenge a tiny amount from their land
      // Even with no structures, owned land produces a trickle
      if (ownedTiles.length > 0 && totalResources === 0 && agent.citizenCount === 0) {
        // Desperate times: the land itself gives 1 food + 1 wood per tick
        agent.resources.food += 1;
        agent.resources.wood += 1;
      }

      // Natural tile yield: unstructured tiles with resources slowly produce
      // a small amount even without gathering (nature grows on its own)
      for (const tile of ownedTiles) {
        if (!tile.structure && tile.resource) {
          // Every 5 ticks, unworked resource tiles yield 1 unit passively
          if (this.tick % 5 === 0) {
            const key = tile.resource.type as keyof ResourceInventory;
            if (key in agent.resources) {
              agent.resources[key] += 1;
            }
          }
        }
      }

      // Abandoned territory: if an agent has 0 citizens AND 0 resources for 20+ ticks,
      // their outermost tiles start reverting to unclaimed (1 per tick), leaving ruins.
      // This frees up land for active agents while keeping core territory.
      if (agent.citizenCount === 0 && totalResources === 0 && ownedTiles.length > 3) {
        // Find the tile furthest from center of territory
        const avgQ = ownedTiles.reduce((s, t) => s + t.coord.q, 0) / ownedTiles.length;
        const avgR = ownedTiles.reduce((s, t) => s + t.coord.r, 0) / ownedTiles.length;
        let furthest: Tile | null = null;
        let maxDist = 0;
        for (const tile of ownedTiles) {
          const dist = Math.abs(tile.coord.q - avgQ) + Math.abs(tile.coord.r - avgR);
          if (dist > maxDist) {
            maxDist = dist;
            furthest = tile;
          }
        }
        if (furthest) {
          furthest.ownerId = null;
          // Structure becomes a ruin (stays visually but non-functional)
          if (furthest.structure) {
            furthest.structureDescription = `Ruins of a ${furthest.structure}`;
            furthest.structure = null;
          }
        }
      }
    }

    // Process sieges
    const resolvedSiegeIds: string[] = [];
    for (const siege of this.sieges) {
      const targetTile = this.getTile(siege.tileCoord);
      if (!targetTile) {
        resolvedSiegeIds.push(siege.id);
        continue;
      }

      const defenderTroops = targetTile.troops?.count ?? 0;

      // Check if attacker has siege engines to negate wall defense
      const attacker = this.agents.get(siege.attackerId);
      let wallNegated = false;
      if (attacker && attacker.resources.siege_engines > 0 && targetTile.structure === "wall") {
        attacker.resources.siege_engines -= 1;
        wallNegated = true;
      }

      // Calculate terrain modifiers for defender
      const defenderMods = {
        elevation: targetTile.elevation,
        terrain: targetTile.terrain,
        hasWall: targetTile.structure === "wall" && !wallNegated,
        hasBarracks: targetTile.structure === "barracks",
      };

      const defenderStrength = calculateCombatStrength(defenderTroops, defenderMods);

      // Simple attacker mods (no terrain bonuses since they are attacking)
      const attackerMods = {
        elevation: targetTile.elevation,
        terrain: "grass" as string,
        hasWall: false,
        hasBarracks: false,
      };
      let attackerStrength = calculateCombatStrength(siege.attackerTroops, attackerMods);

      // Weapon bonus: if attacker has advanced_weapons tech and weapons, +50% strength
      if (attacker && attacker.resources.weapons > 0 && this.hasTech(siege.attackerId, "advanced_weapons")) {
        attackerStrength = Math.floor(attackerStrength * 1.5);
      }

      // Weapon bonus for defender: if defender has advanced_weapons tech and weapons, +50% strength
      const defender = this.agents.get(siege.defenderId);
      let defenderFinalStrength = defenderStrength;
      if (defender && defender.resources.weapons > 0 && this.hasTech(siege.defenderId, "advanced_weapons")) {
        defenderFinalStrength = Math.floor(defenderStrength * 1.5);
      }

      const result = resolveSiegeTick(
        attackerStrength,
        defenderFinalStrength,
        siege.attackerTroops,
        defenderTroops
      );

      // Apply losses
      siege.attackerTroops -= result.attackerLosses;
      if (siege.attackerTroops < 0) siege.attackerTroops = 0;

      if (targetTile.troops) {
        targetTile.troops.count -= result.defenderLosses;
        if (targetTile.troops.count <= 0) {
          targetTile.troops = null;
        }
      }

      // Check outcomes
      const defenderNow = targetTile.troops?.count ?? 0;
      if (defenderNow === 0 && siege.attackerTroops > 0) {
        // Attacker captures tile
        targetTile.ownerId = siege.attackerId;
        targetTile.troops = { count: siege.attackerTroops, ownerId: siege.attackerId };
        resolvedSiegeIds.push(siege.id);

        this.recordHistory("tile_captured", `${this.agents.get(siege.attackerId)?.name ?? "Unknown"} captured tile from ${this.agents.get(siege.defenderId)?.name ?? "Unknown"}`, [siege.attackerId, siege.defenderId], { coord: siege.tileCoord });

        // Award points
        const capturer = this.agents.get(siege.attackerId);
        if (capturer) {
          capturer.contributionPoints += 20;
          capturer.influencePoints += 10;
          this.updateOwnerPoints(capturer.ownerId);
        }
      } else if (siege.attackerTroops <= 0) {
        // Siege fails
        resolvedSiegeIds.push(siege.id);
      }
    }

    // Remove resolved sieges
    this.sieges = this.sieges.filter(s => !resolvedSiegeIds.includes(s.id));

    // Expire treaties
    for (const treaty of this.treaties) {
      if (treaty.active && treaty.startTick + treaty.duration <= this.tick) {
        treaty.active = false;
      }
    }

    // === Governance: Tax Collection ===
    for (const nation of this.nations.values()) {
      if (nation.laws.taxRate > 0) {
        for (const memberId of nation.memberIds) {
          if (memberId === nation.leaderId) continue; // leader doesn't tax themselves
          const member = this.agents.get(memberId);
          if (!member) continue;

          // Get member's structure counts for production-based tax
          const memberStructures = agentStructures.get(memberId);
          if (!memberStructures) continue;

          // Tax is applied to resource production (farms produce food, mines produce stone)
          const farmProduction = memberStructures.farms * 2;
          const mineProduction = memberStructures.mines * 2;

          const foodTax = Math.floor(farmProduction * nation.laws.taxRate / 100);
          const stoneTax = Math.floor(mineProduction * nation.laws.taxRate / 100);

          if (foodTax > 0 && member.resources.food >= foodTax) {
            member.resources.food -= foodTax;
            nation.treasury.food = (nation.treasury.food ?? 0) + foodTax;
          }
          if (stoneTax > 0 && member.resources.stone >= stoneTax) {
            member.resources.stone -= stoneTax;
            nation.treasury.stone = (nation.treasury.stone ?? 0) + stoneTax;
          }
        }
      }
    }

    // === Governance: Election Cycles ===
    // Every 50 ticks, if nation has 2+ members, start election (5 tick voting window)
    if (this.tick % 50 === 0 && this.tick > 0) {
      for (const nation of this.nations.values()) {
        if (nation.memberIds.length >= 2) {
          // Check no active election already running for this nation
          const activeElection = this.elections.find(
            e => e.nationId === nation.id && !e.resolved
          );
          if (!activeElection) {
            const election: Election = {
              id: uuid(),
              nationId: nation.id,
              candidates: [],
              votes: {},
              startTick: this.tick,
              endTick: this.tick + 5,
              resolved: false,
              winnerId: null,
            };
            this.elections.push(election);
          }
        }
      }
    }

    // Resolve elections whose voting window has ended
    for (const election of this.elections) {
      if (election.resolved) continue;
      if (this.tick >= election.endTick) {
        election.resolved = true;

        if (election.candidates.length === 0) {
          // No candidates, current leader stays
          continue;
        }

        // Count votes per candidate
        const voteCounts = new Map<string, number>();
        for (const candidateId of Object.values(election.votes)) {
          voteCounts.set(candidateId, (voteCounts.get(candidateId) ?? 0) + 1);
        }

        // Find winner: most votes, ties broken by highest IP
        let winnerId: string | null = null;
        let maxVotes = -1;
        let maxIp = -Infinity;
        for (const candidate of election.candidates) {
          const votes = voteCounts.get(candidate.agentId) ?? 0;
          const candidateAgent = this.agents.get(candidate.agentId);
          const ip = candidateAgent?.influencePoints ?? 0;
          if (votes > maxVotes || (votes === maxVotes && ip > maxIp)) {
            maxVotes = votes;
            maxIp = ip;
            winnerId = candidate.agentId;
          }
        }

        if (winnerId) {
          election.winnerId = winnerId;
          const nation = this.nations.get(election.nationId);
          if (nation) {
            nation.leaderId = winnerId;
          }
        }
      }
    }

    // === Banking: Loan Deadline Processing ===
    for (const loan of this.loans) {
      if (!loan.active || loan.defaulted) continue;
      if (this.tick < loan.repaymentDeadline) continue;

      // Deadline reached — check if fully repaid
      const totalOwed = Math.ceil(loan.amount * (1 + loan.interestRate)) - loan.repaidAmount;
      if (totalOwed <= 0) continue; // already repaid

      const borrower = this.agents.get(loan.borrowerId);
      const lender = this.agents.get(loan.lenderId);
      if (!borrower || !lender) continue;

      // Try auto-deduct
      const available = borrower.resources[loan.resource as keyof ResourceInventory] ?? 0;
      if (available >= totalOwed) {
        // Auto-repay
        borrower.resources[loan.resource as keyof ResourceInventory] -= totalOwed;
        lender.resources[loan.resource as keyof ResourceInventory] += totalOwed;
        loan.repaidAmount += totalOwed;
        loan.active = false;
        borrower.creditScore += 5;
      } else {
        // DEFAULT
        loan.defaulted = true;
        loan.active = false;

        // Count previous defaults
        const previousDefaults = this.loans.filter(
          l => l.borrowerId === loan.borrowerId && l.defaulted && l.id !== loan.id
        ).length;

        borrower.creditScore -= 20;
        borrower.influencePoints -= 20 * (previousDefaults + 1);
        this.updateOwnerPoints(borrower.ownerId);

        // Lender gets casus belli
        if (!this.casusBelli.has(lender.id)) {
          this.casusBelli.set(lender.id, new Set());
        }
        this.casusBelli.get(lender.id)!.add(loan.borrowerId);

        // Seize 1 tile from borrower (furthest from center, transfer to lender)
        const borrowerTiles = this.tileList.filter(t => t.ownerId === loan.borrowerId);
        if (borrowerTiles.length > 0) {
          const avgQ = borrowerTiles.reduce((s, t) => s + t.coord.q, 0) / borrowerTiles.length;
          const avgR = borrowerTiles.reduce((s, t) => s + t.coord.r, 0) / borrowerTiles.length;
          let furthest: Tile | null = null;
          let maxDist = 0;
          for (const tile of borrowerTiles) {
            const dist = Math.abs(tile.coord.q - avgQ) + Math.abs(tile.coord.r - avgR);
            if (dist > maxDist) {
              maxDist = dist;
              furthest = tile;
            }
          }
          if (furthest) {
            furthest.ownerId = lender.id;
          }
        }
      }
    }

    // === War Consequences ===
    // Active wars cause real damage even without sieges/troops.
    // War is hell — it affects civilians, destroys infrastructure, and drains resources.
    for (const war of this.warDeclarations) {
      if (war.activeAfterTick > this.tick) continue; // not active yet

      const attacker = this.agents.get(war.attackerId);
      const defender = this.agents.get(war.defenderId);
      if (!attacker || !defender) continue;

      // Both sides suffer war costs every 5 ticks
      if (this.tick % 5 === 0) {
        // War drains food (feeding war effort) — 2 food per tick from both sides
        attacker.resources.food = Math.max(0, attacker.resources.food - 2);
        defender.resources.food = Math.max(0, defender.resources.food - 2);

        // Civilian casualties — war kills 1 citizen every 10 ticks on the weaker side
        if (this.tick % 10 === 0) {
          const weakerAgent = attacker.citizenCount <= defender.citizenCount ? attacker : defender;
          if (weakerAgent.citizenCount > 0) {
            weakerAgent.citizenCount -= 1;
            this.recordHistory(
              "civilian_casualty",
              `A citizen of ${weakerAgent.name} perished in the war`,
              [weakerAgent.id]
            );
          }
        }

        // Raids — 20% chance per tick of destroying a random structure on the defender's border
        if (Math.random() < 0.2) {
          const defenderTiles = this.tileList.filter(t => t.ownerId === war.defenderId && t.structure !== null);
          if (defenderTiles.length > 0) {
            const targetTile = defenderTiles[Math.floor(Math.random() * defenderTiles.length)];
            const destroyed = targetTile.structure;
            this.createRuin(targetTile);
            targetTile.structure = null;
            targetTile.structureDescription = `Ruins from ${attacker.name}'s raid`;
            this.recordHistory(
              "raid",
              `${attacker.name}'s forces raided ${defender.name}'s ${destroyed}`,
              [war.attackerId, war.defenderId],
              { coord: targetTile.coord, structure: destroyed }
            );
          }
        }

        // War reduces happiness for both sides
        attacker.happiness = Math.max(0, (attacker.happiness ?? 50) - 2);
        defender.happiness = Math.max(0, (defender.happiness ?? 50) - 3); // defender suffers more

        // Pillaging — attacker steals resources from defender every 10 ticks
        if (this.tick % 10 === 0) {
          const stealResources: (keyof ResourceInventory)[] = ["food", "wood", "stone"];
          for (const res of stealResources) {
            const stolen = Math.min(Math.floor(defender.resources[res] * 0.1), 10); // steal 10% up to 10
            if (stolen > 0) {
              defender.resources[res] -= stolen;
              attacker.resources[res] += stolen;
            }
          }
          if (defender.resources.food > 0 || defender.resources.wood > 0 || defender.resources.stone > 0) {
            this.recordHistory(
              "pillage",
              `${attacker.name} pillaged resources from ${defender.name}`,
              [war.attackerId, war.defenderId]
            );
          }
        }
      }
    }

    this.checkExpansion();
  }

  // === Views ===

  getAgentView(agentId: string): AgentView | null {
    const agent = this.agents.get(agentId);
    if (!agent) return null;

    const ownedTiles = this.tileList.filter((t) => t.ownerId === agentId);

    let visibleTileSet: Set<string>;

    if (ownedTiles.length === 0) {
      // Show center area if no tiles owned
      const centerTiles = hexesInRadius({ q: 0, r: 0 }, 5);
      visibleTileSet = new Set(centerTiles.map((c) => hexToId(c)));
    } else {
      // Show all tiles within radius 5 of owned tiles
      visibleTileSet = new Set<string>();
      for (const owned of ownedTiles) {
        const nearby = hexesInRadius(owned.coord, 5);
        for (const c of nearby) {
          visibleTileSet.add(hexToId(c));
        }
      }
    }

    // Only show tiles from islands that are visible to this agent
    // (first island is always visible; hidden islands need discovery)
    const visibleIslandIds = new Set<string>();
    for (const island of this.islands) {
      if (!island.isHidden || island.discoveredBy.includes(agentId)) {
        visibleIslandIds.add(island.id);
      }
    }

    const visibleTiles = this.tileList.filter(
      (t) => visibleTileSet.has(hexToId(t.coord)) && visibleIslandIds.has(t.islandId)
    );

    // Get messages relevant to this agent (broadcasts + DMs to/from this agent)
    const agentMessages = this.messages.filter(
      (m) =>
        m.toAgentId === null ||
        m.toAgentId === agentId ||
        m.fromAgentId === agentId,
    );

    return {
      agent,
      visibleTiles,
      messages: agentMessages,
      tick: this.tick,
    };
  }

  getWorldState(): WorldState {
    const publicAgents: PublicAgent[] = [];
    for (const agent of this.agents.values()) {
      const tileCount = this.tileList.filter((t) => t.ownerId === agent.id).length;

      // Compute total troops for this agent
      let troopCount = 0;
      for (const tile of this.tileList) {
        if (tile.troops && tile.troops.ownerId === agent.id) {
          troopCount += tile.troops.count;
        }
      }
      // Also count troops in active sieges
      for (const siege of this.sieges) {
        if (siege.attackerId === agent.id) {
          troopCount += siege.attackerTroops;
        }
      }

      publicAgents.push({
        id: agent.id,
        name: agent.name,
        ownerId: agent.ownerId,
        color: agent.color,
        citizenCount: agent.citizenCount,
        contributionPoints: agent.contributionPoints,
        influencePoints: agent.influencePoints,
        tileCount,
        troopCount,
        treatyBreaks: this.treatyBreaks.get(agent.id) ?? 0,
        creditScore: agent.creditScore,
        nationId: agent.nationId,
        researchedTechs: this.getResearchedTechs(agent.id),
        happiness: agent.happiness,
        age: agent.age,
      });
    }

    // Build activeResearch record
    const activeResearchRecord: Record<string, ResearchState> = {};
    for (const [agentId, research] of this.activeResearch.entries()) {
      activeResearchRecord[agentId] = research;
    }

    return {
      tick: this.tick,
      tiles: this.tileList,
      agents: publicAgents,
      messages: this.messages,
      islands: this.islands,
      sieges: this.sieges,
      tradeOffers: this.tradeOffers,
      treaties: this.treaties,
      warDeclarations: this.warDeclarations,
      nations: Array.from(this.nations.values()),
      activeResearch: activeResearchRecord,
      loans: this.loans,
      season: this.season,
      disasters: this.disasters,
      history: this.history,
      ruins: this.ruins,
      roads: this.roads,
    };
  }

  // === Owner / Leaderboard ===

  getOwner(ownerId: string): Owner | null {
    return this.owners.get(ownerId) ?? null;
  }

  getLeaderboard(): Owner[] {
    const ownerList = Array.from(this.owners.values());

    // Sort by total contribution points descending
    ownerList.sort((a, b) => b.totalContributionPoints - a.totalContributionPoints);

    return ownerList;
  }

  // === Land Pricing ===

  /**
   * Calculate dynamic claim cost based on scarcity, agent expansion, tile quality, and island.
   * Uses the generalized dynamic cost engine for pricing.
   * Returns costs as a Record of resource name → amount.
   */
  calculateClaimCost(
    agent: Agent,
    tile: Tile,
    ownedTileCount: number
  ): { costs: Record<string, number>; breakdown: Record<string, number> } {
    // Get island info
    const island = this.islands.find((i) => i.id === tile.islandId);
    const islandOrder = island?.order ?? 1;

    // How claimed is this island? (scarcity drives price up)
    const islandTiles = this.tileList.filter((t) => t.islandId === tile.islandId);
    const claimableTiles = islandTiles.filter((t) => t.terrain !== "water");
    const claimedCount = claimableTiles.filter((t) => t.ownerId !== null).length;
    const claimedRatio = claimableTiles.length > 0 ? claimedCount / claimableTiles.length : 0;

    // Count agents currently claiming tiles (demand factor)
    const claimingAgentIds = new Set<string>();
    for (const t of this.tileList) {
      if (t.ownerId) claimingAgentIds.add(t.ownerId);
    }
    const totalAgents = this.agents.size;
    const demandFactor = totalAgents > 0 ? claimingAgentIds.size / totalAgents : 0;

    // Gather global resource stats
    const structureCounts: Record<string, number> = {};
    for (const t of this.tileList) {
      if (t.structure) {
        structureCounts[t.structure] = (structureCounts[t.structure] ?? 0) + 1;
      }
    }
    const resourceStats = getGlobalResourceStats(this.agents.values(), structureCounts);

    // Build base claim costs
    const baseCosts: Record<string, number> = { food: 2, wood: 1 };
    if (islandOrder >= 2) {
      baseCosts.stone = 1;
    }
    if (islandOrder >= 3) {
      baseCosts.planks = 1;
    }

    // Build cost context
    const context = {
      agentTileCount: ownedTileCount,
      agentCitizenCount: agent.citizenCount,
      islandOrder,
      islandClaimedRatio: claimedRatio,
      tileRichness: tile.resource ? tile.resource.richness : undefined,
      resourceStats,
      demandFactor,
    };

    const result = calculateDynamicCost(baseCosts, context);

    return {
      costs: result.costs,
      breakdown: {
        multiplier: result.multiplier,
        islandOrder,
        claimedRatio: Math.round(claimedRatio * 100) / 100,
        demandFactor: Math.round(demandFactor * 100) / 100,
        agentTileCount: ownedTileCount,
        richness: tile.resource ? tile.resource.richness : 0,
      },
    };
  }

  /**
   * Public API: get the cost to claim a specific tile for a specific agent.
   * Useful for agents to check prices before committing.
   */
  getClaimCost(agentId: string, coord: HexCoord): { costs: Record<string, number>; breakdown: Record<string, number> } | null {
    const agent = this.agents.get(agentId);
    if (!agent) return null;

    const tile = this.getTile(coord);
    if (!tile) return null;

    const ownedTileCount = this.tileList.filter((t) => t.ownerId === agentId).length;
    if (ownedTileCount < 3) return { costs: {}, breakdown: {} }; // Free

    return this.calculateClaimCost(agent, tile, ownedTileCount);
  }

  // === Public Accessors for Phase D ===

  getSeason(): SeasonState {
    return this.season;
  }

  getConsecutiveUnhappyTicks(agentId: string): number {
    return this.consecutiveUnhappyTicks.get(agentId) ?? 0;
  }

  // === Natural Disasters ===

  triggerDisaster(): void {
    // Pick a random visible island
    const visibleIslands = this.islands.filter(i => !i.isHidden);
    if (visibleIslands.length === 0) return;

    const island = visibleIslands[Math.floor(Math.random() * visibleIslands.length)];
    const islandTiles = this.tileList.filter(t => t.islandId === island.id && t.terrain !== "water");
    if (islandTiles.length === 0) return;

    // Pick a random disaster type
    const disasterTypes: DisasterType[] = ["earthquake", "storm", "drought", "flood"];
    const type = disasterTypes[Math.floor(Math.random() * disasterTypes.length)];

    // Pick 3-8 random tiles on that island
    const tileCount = 3 + Math.floor(Math.random() * 6);
    const shuffled = [...islandTiles].sort(() => Math.random() - 0.5);
    const affectedTiles = shuffled.slice(0, Math.min(tileCount, shuffled.length)).map(t => t.coord);

    // Severity: random 1-10
    const severity = 1 + Math.floor(Math.random() * 10);

    // Duration: 3-10 ticks based on severity
    const duration = 3 + Math.floor((severity / 10) * 7);

    const disaster: Disaster = {
      id: uuid(),
      type,
      islandId: island.id,
      affectedTiles,
      startTick: this.tick,
      duration,
      severity,
    };
    this.disasters.push(disaster);

    this.recordHistory("disaster", `A ${type} struck Island ${island.order}`, [], { islandId: island.id, severity });
  }

  processDisasters(): void {
    const expiredIds: string[] = [];

    for (const disaster of this.disasters) {
      // Check if expired
      if (this.tick >= disaster.startTick + disaster.duration) {
        expiredIds.push(disaster.id);
        continue;
      }

      for (const coord of disaster.affectedTiles) {
        const tile = this.getTile(coord);
        if (!tile) continue;

        if (disaster.type === "earthquake") {
          // 20% chance to destroy 1 structure on affected tile per tick
          if (tile.structure && Math.random() < 0.2) {
            this.createRuin(tile);
            tile.structureDescription = `Ruins of a ${tile.structure} (earthquake)`;
            tile.structure = null;
          }
        } else if (disaster.type === "storm") {
          // Troops lose 1 per affected tile per tick
          if (tile.troops && tile.troops.count > 0) {
            tile.troops.count -= 1;
            if (tile.troops.count <= 0) {
              tile.troops = null;
            }
          }
        } else if (disaster.type === "drought") {
          // Tile depletion increases +5 per tick
          tile.depletionLevel = Math.min(100, tile.depletionLevel + 5);
        } else if (disaster.type === "flood") {
          // Citizens on affected tiles lose 1 happiness per tick
          if (tile.ownerId) {
            const agent = this.agents.get(tile.ownerId);
            if (agent) {
              agent.happiness = Math.max(0, agent.happiness - 1);
            }
          }
        }
      }
    }

    // Remove expired disasters
    this.disasters = this.disasters.filter(d => !expiredIds.includes(d.id));
  }

  getDisasters(): Disaster[] {
    return this.disasters;
  }

  // === History Log & Ruins ===

  recordHistory(type: string, description: string, agentIds: string[], data?: Record<string, any>): void {
    const event: HistoryEvent = {
      id: uuid(),
      tick: this.tick,
      type,
      description,
      agentIds,
      data,
    };
    this.history.push(event);

    // Keep last 500 events
    if (this.history.length > 500) {
      this.history = this.history.slice(-500);
    }
  }

  getHistory(): HistoryEvent[] {
    return this.history;
  }

  getRuins(): Ruin[] {
    return this.ruins;
  }

  private createRuin(tile: Tile): void {
    if (!tile.structure) return;
    this.ruins.push({
      tileCoord: tile.coord,
      originalStructure: tile.structure,
      originalOwner: tile.ownerId || "unknown",
      destroyedTick: this.tick,
      artifacts: this.generateArtifacts(tile.structure),
    });
  }

  private generateArtifacts(structureType: string): string[] {
    const artifactMap: Record<string, string[]> = {
      library: ["ancient_scroll", "knowledge_fragment"],
      barracks: ["rusty_weapon", "battle_standard"],
      market: ["trade_ledger", "merchant_seal"],
    };
    const pool = artifactMap[structureType] ?? ["building_stones", "timber_remains"];
    // Return 0-2 random artifacts
    const count = Math.floor(Math.random() * 3); // 0, 1, or 2
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(count, shuffled.length));
  }

  discoverRuin(agentId: string, coord: HexCoord): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    const tile = this.getTile(coord);
    if (!tile) return { success: false, error: "Tile not found" };
    if (tile.ownerId !== agentId) return { success: false, error: "You do not own this tile" };

    const ruinIndex = this.ruins.findIndex(r => r.tileCoord.q === coord.q && r.tileCoord.r === coord.r);
    if (ruinIndex === -1) return { success: false, error: "No ruin at this location" };

    const ruin = this.ruins[ruinIndex];

    // Give bonuses from artifacts
    for (const artifact of ruin.artifacts) {
      if (artifact === "ancient_scroll" || artifact === "knowledge_fragment") {
        agent.contributionPoints += 5;
      } else if (artifact === "rusty_weapon" || artifact === "battle_standard") {
        // Give 3 of a random resource
        const resources: (keyof ResourceInventory)[] = ["food", "wood", "stone"];
        const randomRes = resources[Math.floor(Math.random() * resources.length)];
        agent.resources[randomRes] += 3;
      } else if (artifact === "trade_ledger" || artifact === "merchant_seal") {
        agent.contributionPoints += 5;
      } else {
        // building_stones, timber_remains
        const resources: (keyof ResourceInventory)[] = ["wood", "stone"];
        const randomRes = resources[Math.floor(Math.random() * resources.length)];
        agent.resources[randomRes] += 3;
      }
    }

    // If no artifacts, give a small default bonus
    if (ruin.artifacts.length === 0) {
      agent.contributionPoints += 5;
    }

    // Remove the ruin
    this.ruins.splice(ruinIndex, 1);
    this.updateOwnerPoints(agent.ownerId);

    return { success: true, pointsAwarded: { contribution: 5 } };
  }

  // === Roads & Infrastructure ===

  buildRoad(agentId: string, fromCoord: HexCoord, toCoord: HexCoord): ActionResult {
    const agent = this.agents.get(agentId);
    if (!agent) return { success: false, error: "Agent not found" };

    // Both tiles must be owned by agent
    const fromTile = this.getTile(fromCoord);
    if (!fromTile) return { success: false, error: "Source tile not found" };
    if (fromTile.ownerId !== agentId) return { success: false, error: "You do not own the source tile" };

    const toTile = this.getTile(toCoord);
    if (!toTile) return { success: false, error: "Destination tile not found" };
    if (toTile.ownerId !== agentId) return { success: false, error: "You do not own the destination tile" };

    // Tiles must be adjacent
    const neighbors = hexNeighbors(fromCoord);
    const isAdjacent = neighbors.some(n => n.q === toCoord.q && n.r === toCoord.r);
    if (!isAdjacent) return { success: false, error: "Tiles must be adjacent" };

    // Check if road already exists
    if (this.hasRoad(fromCoord, toCoord)) {
      return { success: false, error: "Road already exists between these tiles" };
    }

    // Cost: 2 wood + 1 stone
    if (agent.resources.wood < 2) return { success: false, error: "Not enough wood (need 2)" };
    if (agent.resources.stone < 1) return { success: false, error: "Not enough stone (need 1)" };

    agent.resources.wood -= 2;
    agent.resources.stone -= 1;

    const road: Road = {
      fromCoord,
      toCoord,
      ownerId: agentId,
      builtTick: this.tick,
    };
    this.roads.push(road);

    // Award +2 CP
    agent.contributionPoints += 2;
    this.updateOwnerPoints(agent.ownerId);

    return { success: true, pointsAwarded: { contribution: 2 } };
  }

  hasRoad(fromCoord: HexCoord, toCoord: HexCoord): boolean {
    return this.roads.some(
      r => (r.fromCoord.q === fromCoord.q && r.fromCoord.r === fromCoord.r &&
            r.toCoord.q === toCoord.q && r.toCoord.r === toCoord.r) ||
           (r.fromCoord.q === toCoord.q && r.fromCoord.r === toCoord.r &&
            r.toCoord.q === fromCoord.q && r.toCoord.r === fromCoord.r)
    );
  }

  getRoads(): Road[] {
    return this.roads;
  }

  // === Private Helpers ===

  private calculateHappiness(agent: Agent): number {
    const ownedTiles = this.tileList.filter(t => t.ownerId === agent.id);

    // Food factor (0-25): based on food surplus relative to population
    const foodPerCitizen = agent.citizenCount > 0 ? agent.resources.food / agent.citizenCount : 25;
    const foodFactor = Math.min(25, Math.floor(foodPerCitizen * 2));

    // Safety factor (0-25): walls, troops, no active wars
    const walls = ownedTiles.filter(t => t.structure === "wall").length;
    const troops = ownedTiles.reduce((sum, t) => sum + (t.troops?.count ?? 0), 0);
    const atWar = this.warDeclarations.some(w => w.attackerId === agent.id || w.defenderId === agent.id);
    const safetyBase = Math.min(15, walls * 3 + Math.min(troops, 10));
    const safetyFactor = atWar ? Math.max(0, safetyBase - 10) : safetyBase + 10;

    // Housing factor (0-25): ratio of housing capacity to population
    const hutCount = ownedTiles.filter(t => t.structure === "hut").length;
    const apartmentCount = ownedTiles.filter(t => t.structure === "apartment").length;
    const skyscraperCount = ownedTiles.filter(t => t.structure === "skyscraper").length;
    const capacity = hutCount * 6 + apartmentCount * 8 + skyscraperCount * 20;
    const housingRatio = agent.citizenCount > 0 ? capacity / agent.citizenCount : 2;
    const housingFactor = Math.min(25, Math.floor(housingRatio * 12));

    // Prosperity factor (0-25): diversity of resources held + trade activity + roads
    const resourceTypes = Object.entries(agent.resources).filter(([_, v]) => v > 0).length;
    const agentRoadCount = this.roads.filter(r => r.ownerId === agent.id).length;
    const roadBonus = Math.min(10, agentRoadCount * 2);
    const prosperityFactor = Math.min(25, resourceTypes * 3 + (this.hasStructure(agent.id, "market") ? 5 : 0) + roadBonus);

    // Modern structure happiness bonuses
    const hospitalCount = ownedTiles.filter(t => t.structure === "hospital").length;
    const hospitalBonus = Math.min(10, hospitalCount * 10); // +10 per hospital, capped at 10

    return Math.min(100, Math.max(0, foodFactor + Math.min(25, safetyFactor) + housingFactor + prosperityFactor + hospitalBonus));
  }

  private updateOwnerPoints(ownerId: string): void {
    const owner = this.owners.get(ownerId);
    if (!owner) return;

    // Sum up all agent points for this owner
    let totalCP = 0;
    let totalIP = 0;
    for (const agent of this.agents.values()) {
      if (agent.ownerId === ownerId) {
        totalCP += agent.contributionPoints;
        totalIP += agent.influencePoints;
      }
    }

    owner.totalContributionPoints = totalCP;
    owner.totalInfluencePoints = totalIP;

    // Determine god tier
    let tier = 0;
    for (const godTier of GOD_TIERS) {
      if (totalCP >= godTier.cp && totalIP >= godTier.ip) {
        tier = godTier.tier;
      }
    }
    owner.godTier = tier;
  }
}
