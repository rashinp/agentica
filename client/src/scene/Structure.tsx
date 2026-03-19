import type { StructureType } from "@agentica/shared";
import { hexToWorld } from "./HexTile";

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

  switch (type) {
    case "hut":
      return (
        <group position={[wx, baseY, wz]}>
          <mesh position={[0, 0.3, 0]} castShadow>
            <boxGeometry args={[0.6, 0.6, 0.6]} />
            <meshStandardMaterial color={color} roughness={0.7} flatShading />
          </mesh>
          <mesh position={[0, 0.75, 0]} castShadow>
            <coneGeometry args={[0.5, 0.4, 4]} />
            <meshStandardMaterial color="#92400e" roughness={0.8} flatShading />
          </mesh>
        </group>
      );
    case "farm":
      return (
        <group position={[wx, baseY, wz]}>
          {[-0.3, 0, 0.3].map((z, i) => (
            <mesh key={i} position={[0, 0.08, z]} castShadow>
              <boxGeometry args={[0.7, 0.15, 0.15]} />
              <meshStandardMaterial color="#84cc16" roughness={0.9} flatShading />
            </mesh>
          ))}
        </group>
      );
    case "mine":
      return (
        <group position={[wx, baseY, wz]}>
          <mesh position={[0, 0.2, 0]} castShadow>
            <boxGeometry args={[0.5, 0.4, 0.5]} />
            <meshStandardMaterial color="#57534e" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[0, 0.2, 0.26]} castShadow>
            <boxGeometry args={[0.25, 0.25, 0.05]} />
            <meshStandardMaterial color="#1c1917" roughness={1} flatShading />
          </mesh>
        </group>
      );
    case "sawmill":
      return (
        <group position={[wx, baseY, wz]}>
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.7, 0.5, 0.5]} />
            <meshStandardMaterial color="#a16207" roughness={0.8} flatShading />
          </mesh>
          <mesh position={[0.4, 0.5, 0]} rotation={[0, 0, Math.PI / 4]} castShadow>
            <cylinderGeometry args={[0.15, 0.15, 0.03, 8]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} flatShading />
          </mesh>
        </group>
      );
    case "masonry":
      return (
        <group position={[wx, baseY, wz]}>
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.6, 0.5, 0.6]} />
            <meshStandardMaterial color="#d6d3d1" roughness={0.7} flatShading />
          </mesh>
          <mesh position={[0.2, 0.6, 0.2]} castShadow>
            <boxGeometry args={[0.12, 0.3, 0.12]} />
            <meshStandardMaterial color="#78716c" roughness={0.8} flatShading />
          </mesh>
        </group>
      );
    case "wall":
      return (
        <group position={[wx, baseY, wz]}>
          <mesh position={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[0.9, 0.7, 0.2]} />
            <meshStandardMaterial color="#78716c" roughness={0.9} flatShading />
          </mesh>
        </group>
      );
    default:
      return null;
  }
}
