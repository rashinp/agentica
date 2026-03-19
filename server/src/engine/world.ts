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
} from "@agentica/shared";
import { STRUCTURE_DEFS, GOD_TIERS } from "@agentica/shared";
import { hexToId, hexNeighbors, hexDistance, hexesInRadius } from "./hex";
import { generateIsland } from "./island";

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

export class World {
  private tiles: Map<string, Tile> = new Map();
  private tileList: Tile[] = [];
  private agents: Map<string, Agent> = new Map();
  private agentsByApiKey: Map<string, Agent> = new Map();
  private agentsByName: Map<string, Agent> = new Map();
  private owners: Map<string, Owner> = new Map();
  private messages: WorldMessage[] = [];
  private tick = 0;
  private colorIndex = 0;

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
    this.messages = [];
    this.tick = 0;
    this.colorIndex = 0;

    const generatedTiles = generateIsland({ q: 0, r: 0 }, targetSize, seed);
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

  // === Agent Registration ===

  registerAgent(name: string, ownerId: string, ownerEmail: string): Agent {
    if (this.agentsByName.has(name)) {
      throw new Error(`Agent name "${name}" is already taken`);
    }

    const agent: Agent = {
      id: uuid(),
      name,
      apiKey: uuid(),
      ownerId,
      color: AGENT_COLORS[this.colorIndex % AGENT_COLORS.length],
      resources: { food: 10, wood: 10, stone: 5, planks: 0, bricks: 0 },
      citizenCount: 0,
      contributionPoints: 0,
      influencePoints: 0,
      createdAt: new Date().toISOString(),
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

    return agent;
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
    const ownedTiles = this.tileList.filter((t) => t.ownerId === agentId);
    if (ownedTiles.length > 0) {
      const neighbors = hexNeighbors(coord);
      const isAdjacent = neighbors.some((n) => {
        const neighborTile = this.getTile(n);
        return neighborTile && neighborTile.ownerId === agentId;
      });
      if (!isAdjacent) {
        return { success: false, error: "Tile must be adjacent to your territory" };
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

    const amount = Math.ceil(tile.resource.richness / 2);
    agent.resources[tile.resource.type] += amount;

    // Award contribution points
    const cpAwarded = 1;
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

  // === Tick Processing ===

  processTick(): void {
    this.tick++;

    // Process structures for each agent
    const agentStructures = new Map<string, { farms: number; mines: number; sawmills: number; masonries: number }>();

    for (const tile of this.tileList) {
      if (tile.ownerId && tile.structure) {
        if (!agentStructures.has(tile.ownerId)) {
          agentStructures.set(tile.ownerId, { farms: 0, mines: 0, sawmills: 0, masonries: 0 });
        }
        const counts = agentStructures.get(tile.ownerId)!;
        if (tile.structure === "farm") counts.farms++;
        else if (tile.structure === "mine") counts.mines++;
        else if (tile.structure === "sawmill") counts.sawmills++;
        else if (tile.structure === "masonry") counts.masonries++;
      }
    }

    for (const agent of this.agents.values()) {
      const counts = agentStructures.get(agent.id) ?? { farms: 0, mines: 0, sawmills: 0, masonries: 0 };

      // Farms produce 2 food each
      agent.resources.food += counts.farms * 2;

      // Mines produce 2 stone each
      agent.resources.stone += counts.mines * 2;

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

      // Citizens consume food: ceil(citizenCount / 2)
      if (agent.citizenCount > 0) {
        const foodNeeded = Math.ceil(agent.citizenCount / 2);
        agent.resources.food -= foodNeeded;

        // If food goes negative, citizens leave
        if (agent.resources.food < 0) {
          const deficit = Math.abs(agent.resources.food);
          const citizensLeaving = Math.min(agent.citizenCount, Math.ceil(deficit));
          agent.citizenCount -= citizensLeaving;
          agent.resources.food = 0;
        }
      }
    }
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

    const visibleTiles = this.tileList.filter((t) => visibleTileSet.has(hexToId(t.coord)));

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
      publicAgents.push({
        id: agent.id,
        name: agent.name,
        ownerId: agent.ownerId,
        color: agent.color,
        citizenCount: agent.citizenCount,
        contributionPoints: agent.contributionPoints,
        influencePoints: agent.influencePoints,
        tileCount,
      });
    }

    return {
      tick: this.tick,
      tiles: this.tileList,
      agents: publicAgents,
      messages: this.messages,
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

  // === Private Helpers ===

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
