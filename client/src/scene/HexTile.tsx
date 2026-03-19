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

// Seeded random for per-tile colour variation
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

export function hexToWorld(q: number, r: number): [number, number, number] {
  const x = HEX_SIZE * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
  const z = HEX_SIZE * (3 / 2) * r;
  return [x, 0, z];
}

interface HexTileProps {
  tile: Tile;
  ownerColor: string | null;
  onSelect: (tile: Tile) => void;
}

export function HexTile({ tile, ownerColor, onSelect }: HexTileProps) {
  const meshRef = useRef<Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const [wx, , wz] = hexToWorld(tile.coord.q, tile.coord.r);
  const height = tile.elevation * HEX_HEIGHT_UNIT;

  const baseColor = useMemo(
    () => terrainColor(tile.terrain, tile.coord.q, tile.coord.r),
    [tile.terrain, tile.coord.q, tile.coord.r],
  );
  const color = hovered ? "#fbbf24" : ownerColor ?? baseColor;
  const surfaceY = height; // top of the hex

  const isWater = tile.terrain === "water";

  const pointerHandlers = {
    onPointerOver: () => setHovered(true),
    onPointerOut: () => setHovered(false),
    onClick: () => onSelect(tile),
  };

  return (
    <group position={[wx, 0, wz]}>
      {/* ---- Main hex tile ---- */}
      {isWater ? (
        <>
          <WaterTile
            surfaceY={height / 2}
            height={height}
            color={ownerColor ?? baseColor}
            hovered={hovered}
          />
          {/* Invisible hit target for water (water mesh animates so we need a stable target) */}
          <mesh position={[0, height / 2, 0]} {...pointerHandlers}>
            <cylinderGeometry
              args={[HEX_SIZE * 0.95, HEX_SIZE * 0.95, height, 6]}
            />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </>
      ) : (
        <mesh
          ref={meshRef}
          position={[0, height / 2, 0]}
          castShadow
          receiveShadow
          {...pointerHandlers}
        >
          <cylinderGeometry
            args={[HEX_SIZE * 0.95, HEX_SIZE * 0.95, height, 6]}
          />
          <meshStandardMaterial color={color} roughness={0.8} flatShading />
        </mesh>
      )}

      {/* ---- Terrain decorations ---- */}
      {tile.terrain === "grass" && (
        <GrassDecoration
          q={tile.coord.q}
          r={tile.coord.r}
          surfaceY={surfaceY}
        />
      )}
      {tile.terrain === "forest" && (
        <ForestDecoration
          q={tile.coord.q}
          r={tile.coord.r}
          surfaceY={surfaceY}
        />
      )}
      {tile.terrain === "rock" && (
        <RockDecoration
          q={tile.coord.q}
          r={tile.coord.r}
          surfaceY={surfaceY}
        />
      )}

      {/* ---- Resource indicator ---- */}
      {tile.resource && (
        <ResourceIndicator type={tile.resource.type} surfaceY={surfaceY} />
      )}

      {/* ---- Island underside ---- */}
      <IslandUnderside elevation={tile.elevation} />
    </group>
  );
}
