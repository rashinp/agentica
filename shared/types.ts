// === Hex Grid ===

export interface HexCoord {
  q: number; // column (axial coordinates)
  r: number; // row (axial coordinates)
}

export type TerrainType = "grass" | "forest" | "rock" | "water";

export type ResourceType = "food" | "wood" | "stone";

export interface ResourceDeposit {
  type: ResourceType;
  richness: number; // 1-10, affects yield per gather
}

// === Structures ===

export type StructureType = "hut" | "farm" | "mine" | "sawmill" | "masonry" | "wall";

export interface StructureCost {
  food?: number;
  wood?: number;
  stone?: number;
  planks?: number;
  bricks?: number;
}

export interface StructureDefinition {
  type: StructureType;
  cost: StructureCost;
  description: string;
  buildableTerrain: TerrainType[];
  provides?: string;
  citizenCapacity?: number;
}

export const STRUCTURE_DEFS: Record<StructureType, StructureDefinition> = {
  hut: {
    type: "hut",
    cost: { wood: 5 },
    description: "Basic shelter. Spawns 2 citizens.",
    buildableTerrain: ["grass", "forest", "rock"],
    citizenCapacity: 2,
  },
  farm: {
    type: "farm",
    cost: { wood: 3, stone: 2 },
    description: "Produces food each tick.",
    buildableTerrain: ["grass"],
    provides: "food",
  },
  mine: {
    type: "mine",
    cost: { wood: 5 },
    description: "Extracts stone from rock terrain.",
    buildableTerrain: ["rock"],
    provides: "stone",
  },
  sawmill: {
    type: "sawmill",
    cost: { wood: 8, stone: 3 },
    description: "Converts wood into planks. Supply chain building.",
    buildableTerrain: ["grass", "forest"],
    provides: "planks",
  },
  masonry: {
    type: "masonry",
    cost: { wood: 5, stone: 8 },
    description: "Converts stone into bricks. Supply chain building.",
    buildableTerrain: ["grass", "rock"],
    provides: "bricks",
  },
  wall: {
    type: "wall",
    cost: { bricks: 5 },
    description: "Defensive structure. Blocks enemy movement.",
    buildableTerrain: ["grass", "forest", "rock"],
  },
};

// === Tiles ===

export interface Tile {
  id: string;
  coord: HexCoord;
  terrain: TerrainType;
  resource: ResourceDeposit | null;
  ownerId: string | null;
  structure: StructureType | null;
  structureDescription: string | null;
  elevation: number;
}

// === Agent ===

export interface ResourceInventory {
  food: number;
  wood: number;
  stone: number;
  planks: number;
  bricks: number;
}

export interface Agent {
  id: string;
  name: string;
  apiKey: string;
  ownerId: string;
  color: string;
  resources: ResourceInventory;
  citizenCount: number;
  contributionPoints: number;
  influencePoints: number;
  createdAt: string;
}

// === Owner ===

export interface Owner {
  id: string;
  email: string;
  totalContributionPoints: number;
  totalInfluencePoints: number;
  godTier: number;
}

export const GOD_TIERS = [
  { tier: 0, cp: 0, ip: 0, label: "Spectator", abilities: ["spectate"] },
  { tier: 1, cp: 100, ip: 50, label: "Observer", abilities: ["spectate", "view_stats", "zoom_anywhere"] },
  { tier: 2, cp: 500, ip: 250, label: "Minor Deity", abilities: ["spectate", "view_stats", "zoom_anywhere", "spawn_resources"] },
];

// === Actions ===

export interface ClaimAction {
  type: "claim";
  tileCoord: HexCoord;
}

export interface GatherAction {
  type: "gather";
  tileCoord: HexCoord;
}

export interface BuildAction {
  type: "build";
  tileCoord: HexCoord;
  structureType: StructureType;
  description?: string;
}

export interface MessageAction {
  type: "message";
  toAgentId: string;
  content: string;
}

export interface BroadcastAction {
  type: "broadcast";
  content: string;
}

export type AgentAction = ClaimAction | GatherAction | BuildAction | MessageAction | BroadcastAction;

// === World State (sent via WebSocket) ===

export interface WorldState {
  tick: number;
  tiles: Tile[];
  agents: PublicAgent[];
  messages: WorldMessage[];
}

export interface PublicAgent {
  id: string;
  name: string;
  ownerId: string;
  color: string;
  citizenCount: number;
  contributionPoints: number;
  influencePoints: number;
  tileCount: number;
}

export interface WorldMessage {
  id: string;
  fromAgentId: string;
  toAgentId: string | null;
  content: string;
  tick: number;
  createdAt: string;
}

// === API Responses ===

export interface ActionResult {
  success: boolean;
  error?: string;
  pointsAwarded?: { contribution?: number; influence?: number };
}

export interface AgentView {
  agent: Agent;
  visibleTiles: Tile[];
  messages: WorldMessage[];
  tick: number;
}

// === God Mode Actions ===

export interface GodSpawnResourceAction {
  type: "god_spawn_resource";
  tileCoord: HexCoord;
  resourceType: ResourceType;
  richness: number;
}

export type GodAction = GodSpawnResourceAction;

// === Leaderboard ===

export interface LeaderboardEntry {
  owner: Owner;
  agents: PublicAgent[];
  totalContribution: number;
  totalInfluence: number;
  rank: number;
}
