import type { StructureType } from "@agentica/shared";
import { hexToWorld } from "./HexTile";
import {
  GameHouse,
  GameFarm,
  GameMarket,
  GameBarracks,
  GamePort,
  GameMine,
  GameSawmill,
  GameForge,
  GameTreasury,
  GameLibrary,
  GameIntelligencePost,
  GameWorkshop,
  GameMasonry,
  GameWall,
  GameArmory,
  GameSiegeWorkshop,
  GameApartment,
  GameFactory,
  GameBank,
  GameHospital,
  GameSchool,
  GamePowerPlant,
  GameSkyscraper,
  GameAirport,
} from "./GameModels";

const HEX_HEIGHT_UNIT = 0.4;
const ISLAND_BASE_Y = -2.2;

interface StructureProps {
  type: StructureType;
  q: number;
  r: number;
  elevation: number;
  color: string;
}

export function Structure({ type, q, r, elevation, color }: StructureProps) {
  const [wx, , wz] = hexToWorld(q, r);
  const baseY = ISLAND_BASE_Y + elevation * HEX_HEIGHT_UNIT;
  const pos: [number, number, number] = [wx, baseY, wz];

  switch (type) {
    case "hut":
      return <GameHouse position={pos} color={color} elevation={elevation} />;
    case "farm":
      return <GameFarm position={pos} elevation={elevation} />;
    case "mine":
      return <GameMine position={pos} />;
    case "sawmill":
      return <GameSawmill position={pos} />;
    case "masonry":
      return <GameMasonry position={pos} />;
    case "wall":
      return <GameWall position={pos} />;
    case "port":
      return <GamePort position={pos} elevation={elevation} />;
    case "barracks":
      return <GameBarracks position={pos} elevation={elevation} color={color} />;
    case "treasury":
      return <GameTreasury position={pos} />;
    case "market":
      return <GameMarket position={pos} elevation={elevation} color={color} />;
    case "library":
      return <GameLibrary position={pos} />;
    case "intelligence_post":
      return <GameIntelligencePost position={pos} />;
    case "forge":
      return <GameForge position={pos} />;
    case "workshop":
      return <GameWorkshop position={pos} />;
    case "armory":
      return <GameArmory position={pos} />;
    case "siege_workshop":
      return <GameSiegeWorkshop position={pos} />;
    case "apartment":
      return <GameApartment position={pos} />;
    case "factory":
      return <GameFactory position={pos} />;
    case "bank":
      return <GameBank position={pos} />;
    case "hospital":
      return <GameHospital position={pos} />;
    case "school":
      return <GameSchool position={pos} />;
    case "power_plant":
      return <GamePowerPlant position={pos} />;
    case "skyscraper":
      return <GameSkyscraper position={pos} />;
    case "airport":
      return <GameAirport position={pos} />;
    default:
      return null;
  }
}
