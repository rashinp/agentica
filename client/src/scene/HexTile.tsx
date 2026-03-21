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
      // Warm greens with golden-green variation — 20-30% spread
      const rand = seededRandom(q, r, 9000);
      const baseColors = ["#7cb342", "#8bc34a", "#9ccc65", "#aed581", "#7cb342"];
      const idx = Math.floor(rand * baseColors.length);
      // Add per-tile noise on top
      const rShift = Math.floor((seededRandom(q, r, 9050) - 0.5) * 40);
      const gShift = Math.floor((seededRandom(q, r, 9051) - 0.5) * 30);
      const base = baseColors[idx];
      const hex = base.slice(1);
      const bigint = parseInt(hex, 16);
      const rv = Math.min(255, Math.max(0, ((bigint >> 16) & 255) + rShift));
      const gv = Math.min(255, Math.max(0, ((bigint >> 8) & 255) + gShift));
      const bv = Math.min(255, Math.max(0, (bigint & 255) + Math.floor(rShift * 0.3)));
      return `rgb(${rv}, ${gv}, ${bv})`;
    }
    case "forest": {
      // Deeper rich greens with dark accents
      const rand = seededRandom(q, r, 9001);
      const baseColors = ["#2e7d32", "#388e3c", "#1b5e20", "#33691e", "#2e7d32"];
      const idx = Math.floor(rand * baseColors.length);
      const rShift = Math.floor((seededRandom(q, r, 9060) - 0.5) * 30);
      const gShift = Math.floor((seededRandom(q, r, 9061) - 0.5) * 25);
      const base = baseColors[idx];
      const hex = base.slice(1);
      const bigint = parseInt(hex, 16);
      const rv = Math.min(255, Math.max(0, ((bigint >> 16) & 255) + rShift));
      const gv = Math.min(255, Math.max(0, ((bigint >> 8) & 255) + gShift));
      const bv = Math.min(255, Math.max(0, (bigint & 255) + Math.floor(rShift * 0.2)));
      return `rgb(${rv}, ${gv}, ${bv})`;
    }
    case "rock": {
      // Warm greys with orange-brown tints
      const rand = seededRandom(q, r, 9002);
      const baseColors = ["#8d6e63", "#a1887f", "#795548", "#8d6e63", "#6d4c41"];
      const idx = Math.floor(rand * baseColors.length);
      const shift = Math.floor((seededRandom(q, r, 9070) - 0.5) * 35);
      const base = baseColors[idx];
      const hex = base.slice(1);
      const bigint = parseInt(hex, 16);
      const rv = Math.min(255, Math.max(0, ((bigint >> 16) & 255) + shift));
      const gv = Math.min(255, Math.max(0, ((bigint >> 8) & 255) + Math.floor(shift * 0.8)));
      const bv = Math.min(255, Math.max(0, (bigint & 255) + Math.floor(shift * 0.6)));
      return `rgb(${rv}, ${gv}, ${bv})`;
    }
    case "water":
      // Vibrant turquoise
      return seededRandom(q, r, 9003) > 0.5 ? "#00acc1" : "#4dd0e1";
    default:
      return "#888888";
  }
}

function terrainSideColor(terrain: string, q: number, r: number): string {
  switch (terrain) {
    case "grass": {
      // Darker warm green for sides
      const rShift = Math.floor(seededRandom(q, r, 9010) * 20);
      return `rgb(${85 + rShift}, ${130 + rShift}, ${50 + Math.floor(rShift * 0.5)})`;
    }
    case "forest": {
      const shift = Math.floor(seededRandom(q, r, 9011) * 15);
      return `rgb(${18 + shift}, ${70 + shift}, ${25 + Math.floor(shift * 0.5)})`;
    }
    case "rock": {
      // Warm brown-grey sides
      const shift = Math.floor(seededRandom(q, r, 9012) * 20);
      return `rgb(${90 + shift}, ${70 + Math.floor(shift * 0.8)}, ${55 + Math.floor(shift * 0.6)})`;
    }
    case "water":
      return "#0097a7";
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
      {/* Grass and forest decorations on tiles WITHOUT structures are handled
          by InstancedObjects.tsx (batched InstancedMesh) for much better perf.
          Only render individual decorations here for tiles that have structures,
          or for rock terrain (which has unique per-tile boulders/crystals). */}
      {tile.terrain === "grass" && tile.structure && (
        <GrassDecoration q={q} r={r} surfaceY={surfaceY} />
      )}
      {tile.terrain === "forest" && tile.structure && (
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
      <IslandUnderside elevation={tile.elevation} isEdge={isEdge} hexRadius={bottomRadius} q={q} r={r} />
    </group>
  );
}
