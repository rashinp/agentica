import { useRef, useState } from "react";
import { Mesh } from "three";
import type { Tile } from "@agentica/shared";

const TERRAIN_COLORS: Record<string, string> = {
  grass: "#4ade80",
  forest: "#166534",
  rock: "#78716c",
  water: "#3b82f6",
};

const HEX_SIZE = 1;
const HEX_HEIGHT_UNIT = 0.4;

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

  const baseColor = TERRAIN_COLORS[tile.terrain] ?? "#888";
  const color = hovered ? "#fbbf24" : ownerColor ?? baseColor;

  return (
    <group position={[wx, 0, wz]}>
      <mesh
        ref={meshRef}
        position={[0, height / 2, 0]}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
        onClick={() => onSelect(tile)}
        castShadow
        receiveShadow
      >
        <cylinderGeometry args={[HEX_SIZE * 0.95, HEX_SIZE * 0.95, height, 6]} />
        <meshStandardMaterial color={color} roughness={0.8} flatShading />
      </mesh>
      {tile.resource && (
        <mesh position={[0, height + 0.15, 0]}>
          <sphereGeometry args={[0.15, 8, 8]} />
          <meshStandardMaterial
            color={tile.resource.type === "food" ? "#fbbf24" : tile.resource.type === "wood" ? "#92400e" : "#a8a29e"}
            emissive={tile.resource.type === "food" ? "#fbbf24" : tile.resource.type === "wood" ? "#92400e" : "#a8a29e"}
            emissiveIntensity={0.3}
          />
        </mesh>
      )}
    </group>
  );
}
