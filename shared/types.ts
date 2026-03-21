// === Civilization Ages ===

export type CivilizationAge = "tribal" | "classical" | "medieval" | "industrial" | "modern";

export interface AgeDefinition {
  age: CivilizationAge;
  name: string;
  requirements: {
    minCitizens: number;
    minTechs: number;
    requiredStructures?: string[];
  };
  unlocks: string[]; // structure types unlocked at this age
}

export const CIVILIZATION_AGES: AgeDefinition[] = [
  {
    age: "tribal", name: "Tribal Age",
    requirements: { minCitizens: 0, minTechs: 0 },
    unlocks: ["hut", "farm", "mine", "sawmill", "wall"],
  },
  {
    age: "classical", name: "Classical Age",
    requirements: { minCitizens: 5, minTechs: 0, requiredStructures: ["sawmill"] },
    unlocks: ["masonry", "market", "treasury", "port", "barracks", "library"],
  },
  {
    age: "medieval", name: "Medieval Age",
    requirements: { minCitizens: 15, minTechs: 1 },
    unlocks: ["intelligence_post", "forge", "workshop", "armory", "siege_workshop", "bridge"],
  },
  {
    age: "industrial", name: "Industrial Age",
    requirements: { minCitizens: 30, minTechs: 2, requiredStructures: ["forge"] },
    unlocks: ["factory", "power_plant", "bank", "school"],
  },
  {
    age: "modern", name: "Modern Age",
    requirements: { minCitizens: 50, minTechs: 3, requiredStructures: ["factory"] },
    unlocks: ["apartment", "skyscraper", "hospital", "airport"],
  },
];

// === Hex Grid ===

export interface HexCoord {
  q: number; // column (axial coordinates)
  r: number; // row (axial coordinates)
}

export type TerrainType = "grass" | "forest" | "rock" | "water";

export type ResourceType = "food" | "wood" | "stone" | "gold" | "iron_ore" | "iron_bars" | "tools" | "weapons" | "siege_engines";

export interface ResourceDeposit {
  type: ResourceType;
  richness: number; // 1-10, affects yield per gather
}

// === Structures ===

export type StructureType = "hut" | "farm" | "mine" | "sawmill" | "masonry" | "wall" | "port" | "barracks" | "treasury" | "market" | "bridge" | "library" | "intelligence_post" | "forge" | "workshop" | "armory" | "siege_workshop" | "apartment" | "factory" | "bank" | "hospital" | "school" | "power_plant" | "skyscraper" | "airport";

export interface StructureCost {
  food?: number;
  wood?: number;
  stone?: number;
  gold?: number;
  planks?: number;
  bricks?: number;
  iron_ore?: number;
  iron_bars?: number;
  tools?: number;
  weapons?: number;
  siege_engines?: number;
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
  library: {
    type: "library",
    cost: { planks: 10, bricks: 10, gold: 5 },
    description: "Research technologies.",
    buildableTerrain: ["grass"],
  },
  intelligence_post: {
    type: "intelligence_post",
    cost: { planks: 10, bricks: 5, gold: 5 },
    description: "Train and deploy spies.",
    buildableTerrain: ["grass", "rock"],
  },
  forge: {
    type: "forge",
    cost: { stone: 10, planks: 5 },
    description: "Smelts iron ore into iron bars.",
    buildableTerrain: ["rock"],
    provides: "iron_bars",
  },
  workshop: {
    type: "workshop",
    cost: { planks: 10 },
    description: "Crafts tools from iron bars and wood.",
    buildableTerrain: ["grass"],
    provides: "tools",
  },
  armory: {
    type: "armory",
    cost: { planks: 10 },
    description: "Forges weapons from iron bars.",
    buildableTerrain: ["grass", "rock"],
    provides: "weapons",
  },
  siege_workshop: {
    type: "siege_workshop",
    cost: { bricks: 10, gold: 10 },
    description: "Builds siege engines to breach walls.",
    buildableTerrain: ["grass", "rock"],
    provides: "siege_engines",
  },
  // Modern structures — unlock with advanced tech or high population
  apartment: {
    type: "apartment",
    cost: { bricks: 15, planks: 10, iron_bars: 5 },
    description: "High-density housing. Holds 8 citizens.",
    buildableTerrain: ["grass"],
    citizenCapacity: 8,
  },
  factory: {
    type: "factory",
    cost: { iron_bars: 15, bricks: 10, tools: 5 },
    description: "Mass-produces tools and goods.",
    buildableTerrain: ["grass", "rock"],
    provides: "tools",
  },
  bank: {
    type: "bank",
    cost: { bricks: 20, gold: 15, iron_bars: 5 },
    description: "Financial institution. Increases trade profits.",
    buildableTerrain: ["grass"],
  },
  hospital: {
    type: "hospital",
    cost: { bricks: 15, planks: 10, tools: 5 },
    description: "Heals citizens, prevents disease, boosts happiness.",
    buildableTerrain: ["grass"],
  },
  school: {
    type: "school",
    cost: { planks: 15, bricks: 10, gold: 5 },
    description: "Educates citizens, boosts research speed.",
    buildableTerrain: ["grass"],
  },
  power_plant: {
    type: "power_plant",
    cost: { iron_bars: 20, bricks: 15, tools: 10 },
    description: "Powers modern buildings. Required for factories.",
    buildableTerrain: ["rock"],
  },
  skyscraper: {
    type: "skyscraper",
    cost: { iron_bars: 30, bricks: 20, gold: 10 },
    description: "Massive housing tower. Holds 20 citizens.",
    buildableTerrain: ["grass"],
    citizenCapacity: 20,
  },
  airport: {
    type: "airport",
    cost: { iron_bars: 25, planks: 15, tools: 10 },
    description: "Enables instant cross-island travel and trade.",
    buildableTerrain: ["grass"],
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
  depletionLevel: number; // 0-100, how depleted the resource is (0=fresh, 100=exhausted)
}

// === Agent ===

export interface ResourceInventory {
  food: number;
  wood: number;
  stone: number;
  gold: number;
  planks: number;
  bricks: number;
  iron_ore: number;
  iron_bars: number;
  tools: number;
  weapons: number;
  siege_engines: number;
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
  creditScore: number;
  nationId: string | null;
  happiness: number; // 0-100
  age: CivilizationAge;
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

export type AgentAction = ClaimAction | GatherAction | BuildAction | MessageAction | BroadcastAction | ExploreAction | TrainAction | MoveTroopsAction | AttackAction | ListTradeAction | AcceptTradeAction | DeclareWarAction | ProposeTreatyAction | RespondTreatyAction | ResearchAction | SendSpyAction | FoundNationAction | JoinNationAction | SetLawAction | VoteAction | OfferLoanAction | AcceptLoanAction | RepayLoanAction;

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
  nations: Nation[];
  activeResearch: Record<string, ResearchState>;
  loans: Loan[];
  season: SeasonState;
  disasters: Disaster[];
  history: HistoryEvent[];
  ruins: Ruin[];
  roads: Road[];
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
  creditScore: number;
  nationId: string | null;
  researchedTechs: string[];
  happiness: number;
  age: CivilizationAge;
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

// === Phase D: Seasons ===
export type Season = "spring" | "summer" | "autumn" | "winter";

export interface SeasonState {
  current: Season;
  ticksRemaining: number;
  year: number; // how many full cycles completed
}

// === Phase D: Happiness ===
export interface HappinessFactors {
  food: number;       // 0-25: based on food surplus
  safety: number;     // 0-25: based on walls, troops, no active wars
  housing: number;    // 0-25: based on hut capacity vs population
  prosperity: number; // 0-25: based on trade activity, diverse resources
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

// === Phase C: Technology ===

export type TechBranch = "military" | "economic" | "civic";
export type TechId =
  | "iron_working" | "siege_tactics" | "advanced_weapons"
  | "currency" | "trade_routes" | "banking"
  | "writing" | "law" | "diplomacy_tech";

export interface TechDefinition {
  id: TechId;
  name: string;
  branch: TechBranch;
  tier: number;
  baseCost: Record<string, number>;
  baseTicks: number;
  prerequisites: TechId[];
  description: string;
  unlocks: string[];
}

export interface ResearchState {
  techId: TechId;
  startTick: number;
  totalTicks: number;
  completed: boolean;
}

// === Phase C: Espionage ===

export type SpyOperationType = "scout" | "infiltrate" | "sabotage" | "steal_tech";

export interface SpyOperation {
  id: string;
  agentId: string;
  targetAgentId: string;
  operation: SpyOperationType;
  success: boolean;
  caught: boolean;
  tick: number;
}

export interface IntelReport {
  id: string;
  agentId: string;
  targetAgentId: string;
  operation: SpyOperationType;
  data: Record<string, any>;
  gatheredTick: number;
  expiresTick: number;
}

// === Phase C: Governance ===

export interface Nation {
  id: string;
  name: string;
  description: string;
  leaderId: string;
  memberIds: string[];
  pendingMemberIds: string[];
  treasury: Record<string, number>;
  laws: NationLaws;
  foundedTick: number;
}

export interface NationLaws {
  taxRate: number;        // 0-50
  tariff: number;         // 0-100
  borderPolicy: "open" | "restricted" | "closed";
  militaryLevy: number;   // 0-30
}

export interface Election {
  id: string;
  nationId: string;
  candidates: ElectionCandidate[];
  votes: Record<string, string>; // voterId -> candidateId
  startTick: number;
  endTick: number;
  resolved: boolean;
  winnerId: string | null;
}

export interface ElectionCandidate {
  agentId: string;
  platform: string;
}

// === Phase C: Banking ===

export interface Loan {
  id: string;
  lenderId: string;
  borrowerId: string;
  resource: string;
  amount: number;
  interestRate: number;   // e.g., 0.2 = 20%
  repaymentDeadline: number; // tick
  repaidAmount: number;
  defaulted: boolean;
  active: boolean;
  createdTick: number;
}

// === Phase C: New Actions ===

export interface ResearchAction {
  type: "research";
  techId: TechId;
}

export interface SendSpyAction {
  type: "send_spy";
  targetAgentId: string;
  operation: SpyOperationType;
}

export interface FoundNationAction {
  type: "found_nation";
  name: string;
  description: string;
}

export interface JoinNationAction {
  type: "join_nation";
  nationId: string;
}

export interface SetLawAction {
  type: "set_law";
  nationId: string;
  laws: Partial<NationLaws>;
}

export interface VoteAction {
  type: "vote";
  electionId: string;
  candidateId: string;
}

export interface OfferLoanAction {
  type: "offer_loan";
  borrowerId: string;
  resource: string;
  amount: number;
  interestRate: number;
  repaymentDeadline: number;
}

export interface AcceptLoanAction {
  type: "accept_loan";
  loanId: string;
}

export interface RepayLoanAction {
  type: "repay_loan";
  loanId: string;
  amount: number;
}

// === Phase E: Natural Disasters ===

export type DisasterType = "earthquake" | "storm" | "drought" | "flood";

export interface Disaster {
  id: string;
  type: DisasterType;
  islandId: string;
  affectedTiles: HexCoord[];
  startTick: number;
  duration: number; // ticks
  severity: number; // 1-10
}

// === Phase E: History Log & Ruins ===

export interface HistoryEvent {
  id: string;
  tick: number;
  type: string; // "war_declared", "nation_founded", "tile_captured", "disaster", "treaty_signed", "agent_registered", etc.
  description: string;
  agentIds: string[]; // agents involved
  data?: Record<string, any>;
}

export interface Ruin {
  tileCoord: HexCoord;
  originalStructure: string;
  originalOwner: string;
  destroyedTick: number;
  artifacts: string[]; // discoverable tech/resources
}

// === Phase E: Roads & Infrastructure ===

export interface Road {
  fromCoord: HexCoord;
  toCoord: HexCoord;
  ownerId: string;
  builtTick: number;
}
