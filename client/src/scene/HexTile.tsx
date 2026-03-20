import { useRef, useState, useMemo } from "react";
import { Mesh } from "three";
import type { Tile } from "@agentica/shared";
import {
  GrassDecoration,
  ForestDecoration,
  RockDecoration,
  WaterTile,
  ResourceIndicator,
  IslandUnderside,
} from "./TerrainDecorations";

const HEX_SIZE = 1;
const HEX_HEIGHT_UNIT = 0.4;

// The island base sits at this Y so the underside dips into the ocean (ocean is at Y=-3)
const ISLAND_BASE_Y = -2.2;

// Seeded random for per-tile variation
function seededRandom(q: number, r: number, index: number): number {
  const seed = q * 73856093 + r * 19349663 + index * 83492791;
  const x = Math.sin(seed) * 43758.5453;
  return x - Math.floor(x);
}

function terrainColor(terrain: string, q: number, r: number): string {
  switch (terrain) {
    case "grass": {
      const shift = Math.floor(seededRandom(q, r, 9000) * 30) - 15;
      const g = 180 + shift;
      return `rgb(74, ${g}, 100)`;
    }
    case "forest": {
      const shift = Math.floor(seededRandom(q, r, 9001) * 20) - 10;
      return `rgb(22, ${101 + shift}, 52)`;
    }
    case "rock": {
      const shift = Math.floor(seededRandom(q, r, 9002) * 20) - 10;
      const base = 113 + shift;
      return `rgb(${base + 5}, ${base}, ${base - 5})`;
    }
    case "water":
      return "#3b82f6";
    default:
      return "#888888";
  }
}

function terrainSideColor(terrain: string, q: number, r: number): string {
  switch (terrain) {
    case "grass":
      return `rgb(55, ${120 + Math.floor(seededRandom(q, r, 9010) * 20)}, 60)`;
    case "forest":
      return `rgb(16, ${70 + Math.floor(seededRandom(q, r, 9011) * 15)}, 35)`;
    case "rock": {
      const base = 80 + Math.floor(seededRandom(q, r, 9012) * 20);
      return `rgb(${base}, ${base - 5}, ${base - 10})`;
    }
    case "water":
      return "#2563eb";
    default:
      return "#666666";
  }
}

// Darken a CSS color by a factor (0=black, 1=original)
function darkenColor(color: string, factor: number): string {
  // Handle rgb(...) format
  const rgbMatch = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
  if (rgbMatch) {
    const r = Math.round(parseInt(rgbMatch[1]) * factor);
    const g = Math.round(parseInt(rgbMatch[2]) * factor);
    const b = Math.round(parseInt(rgbMatch[3]) * factor);
    return `rgb(${r}, ${g}, ${b})`;
  }
  // Handle hex format
  if (color.startsWith("#")) {
    const hex = color.slice(1);
    const bigint = parseInt(hex.length === 3
      ? hex.split("").map(c => c + c).join("")
      : hex, 16);
    const r = Math.round(((bigint >> 16) & 255) * factor);
    const g = Math.round(((bigint >> 8) & 255) * factor);
    const b = Math.round((bigint & 255) * factor);
    return `rgb(${r}, ${g}, ${b})`;
  }
  return color;
}

export function hexToWorld(q: number, r: number): [number, number, number] {
  const x = HEX_SIZE * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
  const z = HEX_SIZE * (3 / 2) * r;
  return [x, 0, z];
}

interface HexTileProps {
  tile: Tile;
  ownerColor: string | null;
  onSelect: (tile: Tile) => void;
  isEdge: boolean; // whether this tile is at the island edge
}

export function HexTile({ tile, ownerColor, onSelect, isEdge }: HexTileProps) {
  const meshRef = useRef<Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const [wx, , wz] = hexToWorld(tile.coord.q, tile.coord.r);

  const { q, r } = tile.coord;

  // Organic variation per tile
  const tileVariation = useMemo(() => {
    const rotation = (seededRandom(q, r, 5000) - 0.5) * 0.05; // slight Y rotation (±0.025 rad ≈ ±1.4°)
    const sizeVariation = 0.97 + seededRandom(q, r, 5001) * 0.06; // 0.97-1.03
    const edgeDropoff = isEdge ? (seededRandom(q, r, 5002) * 0.3 + 0.1) : 0; // edge tiles slope down
    return { rotation, sizeVariation, edgeDropoff };
  }, [q, r, isEdge]);

  // Height: edge tiles are lower, giving natural slope to shore
  const rawHeight = tile.elevation * HEX_HEIGHT_UNIT;
  const height = Math.max(0.15, rawHeight - tileVariation.edgeDropoff);

  // Hex size — slightly bigger so tiles overlap/touch (no gaps)
  const hexRadius = HEX_SIZE * tileVariation.sizeVariation;
  // Slightly smaller top for a natural rounded-edge feel
  const topRadius = hexRadius * 0.97;
  const bottomRadius = hexRadius;

  const baseColor = useMemo(
    () => terrainColor(tile.terrain, q, r),
    [tile.terrain, q, r],
  );
  const sideColor = useMemo(
    () => terrainSideColor(tile.terrain, q, r),
    [tile.terrain, q, r],
  );

  // Depletion: darken tile color as resources are exhausted
  const depletionLevel = tile.depletionLevel || 0;
  const depletionFactor = 1 - depletionLevel / 150; // gradually darken (100 depletion = ~0.33 factor)
  const adjustedBaseColor = depletionFactor < 0.8
    ? darkenColor(ownerColor ?? baseColor, depletionFactor)
    : ownerColor ?? baseColor;

  const color = hovered ? "#fbbf24" : adjustedBaseColor;
  const surfaceY = height; // top of hex relative to group

  const isWater = tile.terrain === "water";

  const pointerHandlers = {
    onPointerOver: () => setHovered(true),
    onPointerOut: () => setHovered(false),
    onClick: () => onSelect(tile),
  };

  return (
    <group
      position={[wx, ISLAND_BASE_Y, wz]}
      rotation={[0, tileVariation.rotation, 0]}
    >
      {/* ---- Main hex tile ---- */}
      {isWater ? (
        <>
          <WaterTile
            surfaceY={height / 2}
            height={height}
            color={ownerColor ?? baseColor}
            hovered={hovered}
            hexRadius={hexRadius}
          />
          {/* Invisible hit target for water */}
          <mesh position={[0, height / 2, 0]} {...pointerHandlers}>
            <cylinderGeometry args={[hexRadius, hexRadius, height, 6]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </>
      ) : (
        <group>
          {/* Top surface — terrain colored */}
          <mesh
            ref={meshRef}
            position={[0, height / 2, 0]}
            castShadow
            receiveShadow
            {...pointerHandlers}
          >
            <cylinderGeometry args={[topRadius, bottomRadius, height, 6]} />
            <meshStandardMaterial color={color} roughness={0.8} flatShading />
          </mesh>

          {/* Cliff/side extension — darker, extends down to blend with underside */}
          <mesh position={[0, -0.15, 0]} castShadow>
            <cylinderGeometry args={[bottomRadius * 0.98, bottomRadius * 0.92, 0.3, 6]} />
            <meshStandardMaterial color={sideColor} roughness={0.95} flatShading />
          </mesh>
        </group>
      )}

      {/* ---- Terrain decorations ---- */}
      {tile.terrain === "grass" && (
        <GrassDecoration q={q} r={r} surfaceY={surfaceY} />
      )}
      {tile.terrain === "forest" && (
        <ForestDecoration q={q} r={r} surfaceY={surfaceY} />
      )}
      {tile.terrain === "rock" && (
        <RockDecoration q={q} r={r} surfaceY={surfaceY} />
      )}

      {/* ---- Depletion overlay ---- */}
      {depletionLevel > 50 && !isWater && (
        <mesh position={[0, height / 2 + 0.01, 0]}>
          <cylinderGeometry args={[topRadius * 0.99, bottomRadius * 0.99, 0.02, 6]} />
          <meshStandardMaterial
            color={depletionLevel >= 100 ? "#6b7280" : "#78716c"}
            transparent
            opacity={depletionLevel >= 100 ? 0.7 : Math.min(0.5, (depletionLevel - 50) / 100)}
            roughness={1}
            flatShading
            depthWrite={false}
          />
        </mesh>
      )}

      {/* ---- Resource indicator ---- */}
      {tile.resource && (
        <ResourceIndicator type={tile.resource.type} surfaceY={surfaceY} />
      )}

      {/* ---- Island underside — extends into the ocean ---- */}
      <IslandUnderside elevation={tile.elevation} isEdge={isEdge} hexRadius={bottomRadius} />
    </group>
  );
}
