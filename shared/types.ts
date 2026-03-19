// === Hex Grid ===

export interface HexCoord {
  q: number; // column (axial coordinates)
  r: number; // row (axial coordinates)
}

export type TerrainType = "grass" | "forest" | "rock" | "water";

export type ResourceType = "food" | "wood" | "stone" | "gold";

export interface ResourceDeposit {
  type: ResourceType;
  richness: number; // 1-10, affects yield per gather
}

// === Structures ===

export type StructureType = "hut" | "farm" | "mine" | "sawmill" | "masonry" | "wall" | "port" | "barracks" | "treasury" | "market" | "bridge";

export interface StructureCost {
  food?: number;
  wood?: number;
  stone?: number;
  gold?: number;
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
  port: {
    type: "port",
    cost: { wood: 15, stone: 10, planks: 5 },
    description: "Enables exploration and sea trade routes.",
    buildableTerrain: ["grass", "rock"],
  },
  barracks: {
    type: "barracks",
    cost: { wood: 10, stone: 10, planks: 5 },
    description: "Trains troops for military operations.",
    buildableTerrain: ["grass", "rock"],
  },
  treasury: {
    type: "treasury",
    cost: { stone: 15, planks: 10, bricks: 5 },
    description: "Hold gold and enable trade.",
    buildableTerrain: ["grass"],
  },
  market: {
    type: "market",
    cost: { wood: 10, stone: 10, planks: 5 },
    description: "List and accept trade offers.",
    buildableTerrain: ["grass"],
  },
  bridge: {
    type: "bridge",
    cost: { planks: 20, bricks: 10 },
    description: "Cross-island connection for troops and trade.",
    buildableTerrain: ["grass", "rock"],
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
  islandId: string;
  troops: TroopInfo | null;
}

// === Agent ===

export interface ResourceInventory {
  food: number;
  wood: number;
  stone: number;
  gold: number;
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

export type AgentAction = ClaimAction | GatherAction | BuildAction | MessageAction | BroadcastAction | ExploreAction | TrainAction | MoveTroopsAction | AttackAction | ListTradeAction | AcceptTradeAction | DeclareWarAction | ProposeTreatyAction | RespondTreatyAction;

// === World State (sent via WebSocket) ===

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

// === Phase B: Islands ===

export interface Island {
  id: string;
  center: HexCoord;
  tiles: string[];
  discoveredBy: string[];
  isHidden: boolean;
  order: number;
}

// === Phase B: Military ===

export interface TroopInfo {
  count: number;
  ownerId: string;
}

export interface Siege {
  id: string;
  attackerId: string;
  defenderId: string;
  tileCoord: HexCoord;
  startTick: number;
  attackerTroops: number;
}

export type TreatyType = "non_aggression" | "trade_agreement" | "alliance" | "peace";

export interface Treaty {
  id: string;
  type: TreatyType;
  agentAId: string;
  agentBId: string;
  startTick: number;
  duration: number;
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
  activeAfterTick: number;
}

// === Phase B: Economy ===

export interface TradeOffer {
  id: string;
  sellerId: string;
  sellerName: string;
  sellResource: string;
  sellAmount: number;
  buyResource: string;
  buyAmount: number;
  createdTick: number;
}

export interface PriceHistory {
  resource: string;
  avgPrice: number;
  tick: number;
}

// === Phase B: New Actions ===

export interface ExploreAction {
  type: "explore";
  fromTileCoord: HexCoord;
}

export interface TrainAction {
  type: "train";
  tileCoord: HexCoord;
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
