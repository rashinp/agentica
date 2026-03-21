import type { StructureType, CivilizationAge } from "@agentica/shared";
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
  age?: CivilizationAge;
}

/**
 * For "hut" specifically, render different buildings per era:
 * - Tribal: small wooden cottage (GameHouse)
 * - Classical: stone house (bigger GameHouse)
 * - Medieval: timber-frame building (GameHouse with darker color)
 * - Industrial: brick row house (GameApartment style but smaller)
 * - Modern: glass apartment (GameApartment)
 */
function EraHouse({ pos, color, elevation, age }: {
  pos: [number, number, number]; color: string; elevation: number; age: CivilizationAge;
}) {
  // All structures must fit within hex radius (~0.8 units wide)
  switch (age) {
    case "modern":
      // Modern: compact apartment — scaled down to fit hex
      return (
        <group scale={[0.5, 0.55, 0.5]}>
          <GameApartment position={pos} />
        </group>
      );
    case "industrial":
      // Industrial: brick building, taller but same footprint
      return (
        <group scale={[0.9, 1.05, 0.9]}>
          <GameHouse position={pos} color="#8d6e63" elevation={elevation} />
        </group>
      );
    case "medieval":
      // Medieval: timber-frame, slightly taller
      return (
        <group scale={[0.9, 1.0, 0.9]}>
          <GameHouse position={pos} color="#5d4037" elevation={elevation} />
        </group>
      );
    case "classical":
      // Classical: stone house
      return (
        <group scale={[0.85, 0.9, 0.85]}>
          <GameHouse position={pos} color="#a1887f" elevation={elevation} />
        </group>
      );
    default:
      // Tribal: small wooden cottage
      return (
        <group scale={[0.75, 0.8, 0.75]}>
          <GameHouse position={pos} color={color} elevation={elevation} />
        </group>
      );
  }
}

/**
 * Era farm — taller crops but same footprint
 */
function EraFarm({ pos, elevation, age }: {
  pos: [number, number, number]; elevation: number; age: CivilizationAge;
}) {
  // Scale height only, not width — keep within hex
  const s = age === "modern" ? 0.9 : age === "industrial" ? 0.9 : age === "medieval" ? 0.85 : 0.8;
  const h = age === "modern" ? 1.2 : age === "industrial" ? 1.1 : 1.0;
  return (
    <group scale={[s, h, s]}>
      <GameFarm position={pos} elevation={elevation} />
    </group>
  );
}

/**
 * Era wall — gets taller and stronger per age
 */
function EraWall({ pos, age }: {
  pos: [number, number, number]; age: CivilizationAge;
}) {
  // Walls get taller but not wider — must stay within hex
  const heightScale = age === "modern" ? 1.5 : age === "industrial" ? 1.3 : age === "medieval" ? 1.15 : 1.0;
  return (
    <group scale={[0.85, heightScale, 0.85]}>
      <GameWall position={pos} />
    </group>
  );
}

/**
 * Era barracks — taller per age, same footprint
 */
function EraBarracks({ pos, elevation, color, age }: {
  pos: [number, number, number]; elevation: number; color: string; age: CivilizationAge;
}) {
  const h = age === "modern" ? 1.2 : age === "industrial" ? 1.15 : age === "medieval" ? 1.05 : 1.0;
  return (
    <group scale={[0.85, h, 0.85]}>
      <GameBarracks position={pos} elevation={elevation} color={color} />
    </group>
  );
}

export function Structure({ type, q, r, elevation, color, age = "tribal" }: StructureProps) {
  const [wx, , wz] = hexToWorld(q, r);
  const baseY = ISLAND_BASE_Y + elevation * HEX_HEIGHT_UNIT;
  const pos: [number, number, number] = [wx, baseY, wz];

  switch (type) {
    // Era-adaptive structures — change appearance based on civilization age
    case "hut":
      return <EraHouse pos={pos} color={color} elevation={elevation} age={age} />;
    case "farm":
      return <EraFarm pos={pos} elevation={elevation} age={age} />;
    case "wall":
      return <EraWall pos={pos} age={age} />;
    case "barracks":
      return <EraBarracks pos={pos} elevation={elevation} color={color} age={age} />;

    // Age-specific structures (always look the same — they're era-appropriate by definition)
    case "mine":
      return <GameMine position={pos} />;
    case "sawmill":
      return <GameSawmill position={pos} />;
    case "masonry":
      return <GameMasonry position={pos} />;
    case "port":
      return <GamePort position={pos} elevation={elevation} />;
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
    case "bridge":
      return <GameWall position={pos} />;

    // Modern structures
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
