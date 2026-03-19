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
    case "port":
      return (
        <group position={[wx, baseY, wz]}>
          {/* Wooden platform base */}
          <mesh position={[0, 0.3, 0]} castShadow>
            <boxGeometry args={[0.8, 0.04, 0.6]} />
            <meshStandardMaterial color="#7c5e3c" roughness={0.8} flatShading />
          </mesh>
          {/* 4 support posts at corners */}
          {[[-0.35, 0.15, -0.25], [-0.35, 0.15, 0.25], [0.35, 0.15, -0.25], [0.35, 0.15, 0.25]].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]} castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.3, 6]} />
              <meshStandardMaterial color="#5c3a1e" roughness={0.9} flatShading />
            </mesh>
          ))}
          {/* Crane mast - vertical */}
          <mesh position={[0.3, 0.57, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.5, 6]} />
            <meshStandardMaterial color="#5c3a1e" roughness={0.9} flatShading />
          </mesh>
          {/* Crane arm - horizontal */}
          <mesh position={[0.1, 0.8, 0]} castShadow>
            <boxGeometry args={[0.4, 0.03, 0.03]} />
            <meshStandardMaterial color="#92400e" roughness={0.8} flatShading />
          </mesh>
          {/* Rope detail */}
          <mesh position={[-0.05, 0.6, 0]} rotation={[0, 0, 0.6]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.35, 4]} />
            <meshStandardMaterial color="#92400e" roughness={1} flatShading />
          </mesh>
        </group>
      );
    case "barracks":
      return (
        <group position={[wx, baseY, wz]}>
          {/* Main building */}
          <mesh position={[0, 0.225, 0]} castShadow>
            <boxGeometry args={[0.7, 0.45, 0.55]} />
            <meshStandardMaterial color="#6b3e1a" roughness={0.8} flatShading />
          </mesh>
          {/* Flat roof with overhang */}
          <mesh position={[0, 0.465, 0]} castShadow>
            <boxGeometry args={[0.75, 0.03, 0.6]} />
            <meshStandardMaterial color="#4a2c0f" roughness={0.9} flatShading />
          </mesh>
          {/* Crossed weapons - first */}
          <mesh position={[0, 0.25, 0.28]} rotation={[0, 0, Math.PI / 6]} castShadow>
            <cylinderGeometry args={[0.015, 0.015, 0.35, 4]} />
            <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
          </mesh>
          {/* Crossed weapons - second */}
          <mesh position={[0, 0.25, 0.28]} rotation={[0, 0, -Math.PI / 6]} castShadow>
            <cylinderGeometry args={[0.015, 0.015, 0.35, 4]} />
            <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
          </mesh>
          {/* Training dummy - pole */}
          <mesh position={[-0.45, 0.2, 0.15]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.35, 4]} />
            <meshStandardMaterial color="#92400e" roughness={0.9} flatShading />
          </mesh>
          {/* Training dummy - head */}
          <mesh position={[-0.45, 0.4, 0.15]} castShadow>
            <sphereGeometry args={[0.05, 6, 4]} />
            <meshStandardMaterial color="#d6d3d1" roughness={0.7} flatShading />
          </mesh>
          {/* Flag pole on roof */}
          <mesh position={[0.25, 0.78, 0]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.6, 4]} />
            <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
          </mesh>
          {/* Flag */}
          <mesh position={[0.35, 0.95, 0]} castShadow>
            <boxGeometry args={[0.15, 0.1, 0.01]} />
            <meshStandardMaterial color={color} roughness={0.6} flatShading />
          </mesh>
        </group>
      );
    case "treasury":
      return (
        <group position={[wx, baseY, wz]}>
          {/* Main building */}
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.6, 0.5, 0.6]} />
            <meshStandardMaterial color="#a8a29e" roughness={0.7} flatShading />
          </mesh>
          {/* Column left */}
          <mesh position={[-0.2, 0.175, 0.31]} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.35, 6]} />
            <meshStandardMaterial color="#78716c" roughness={0.6} flatShading />
          </mesh>
          {/* Column right */}
          <mesh position={[0.2, 0.175, 0.31]} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.35, 6]} />
            <meshStandardMaterial color="#78716c" roughness={0.6} flatShading />
          </mesh>
          {/* Gold dome on top */}
          <mesh position={[0, 0.55, 0]} castShadow>
            <sphereGeometry args={[0.22, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#b8860b" roughness={0.4} flatShading />
          </mesh>
          {/* Heavy door */}
          <mesh position={[0, 0.18, 0.305]}>
            <boxGeometry args={[0.15, 0.25, 0.02]} />
            <meshStandardMaterial color="#44403c" roughness={1} flatShading />
          </mesh>
          {/* Gold pile - sphere 1 */}
          <mesh position={[0.2, 0.04, 0.35]} castShadow>
            <sphereGeometry args={[0.04, 5, 4]} />
            <meshStandardMaterial color="#daa520" roughness={0.3} flatShading />
          </mesh>
          {/* Gold pile - sphere 2 */}
          <mesh position={[0.28, 0.04, 0.32]} castShadow>
            <sphereGeometry args={[0.035, 5, 4]} />
            <meshStandardMaterial color="#daa520" roughness={0.3} flatShading />
          </mesh>
          {/* Gold pile - sphere 3 */}
          <mesh position={[0.24, 0.08, 0.34]} castShadow>
            <sphereGeometry args={[0.03, 5, 4]} />
            <meshStandardMaterial color="#daa520" roughness={0.3} flatShading />
          </mesh>
        </group>
      );
    case "market":
      return (
        <group position={[wx, baseY, wz]}>
          {/* 4 poles at corners */}
          {[[-0.3, 0.2, -0.2], [-0.3, 0.2, 0.2], [0.3, 0.2, -0.2], [0.3, 0.2, 0.2]].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]} castShadow>
              <cylinderGeometry args={[0.02, 0.02, 0.4, 4]} />
              <meshStandardMaterial color="#92400e" roughness={0.9} flatShading />
            </mesh>
          ))}
          {/* Canopy roof */}
          <mesh position={[0, 0.4, 0]} castShadow>
            <boxGeometry args={[0.7, 0.03, 0.5]} />
            <meshStandardMaterial color="#c2410c" roughness={0.7} flatShading />
          </mesh>
          {/* Display table */}
          <mesh position={[0, 0.15, 0]} castShadow>
            <boxGeometry args={[0.5, 0.08, 0.3]} />
            <meshStandardMaterial color="#d6d3d1" roughness={0.7} flatShading />
          </mesh>
          {/* Goods on table - small boxes/spheres */}
          <mesh position={[-0.12, 0.22, 0.05]} castShadow>
            <boxGeometry args={[0.07, 0.07, 0.07]} />
            <meshStandardMaterial color="#dc2626" roughness={0.6} flatShading />
          </mesh>
          <mesh position={[0.08, 0.22, -0.04]} castShadow>
            <sphereGeometry args={[0.04, 5, 4]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.6} flatShading />
          </mesh>
          <mesh position={[0.18, 0.22, 0.06]} castShadow>
            <boxGeometry args={[0.06, 0.05, 0.06]} />
            <meshStandardMaterial color="#22c55e" roughness={0.6} flatShading />
          </mesh>
          {/* Small sign */}
          <mesh position={[0.35, 0.25, 0]} castShadow>
            <boxGeometry args={[0.02, 0.15, 0.1]} />
            <meshStandardMaterial color="#92400e" roughness={0.8} flatShading />
          </mesh>
        </group>
      );
    case "library":
      return (
        <group position={[wx, baseY, wz]}>
          {/* Main building - warm stone */}
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.6, 0.5, 0.5]} />
            <meshStandardMaterial color="#c2b280" roughness={0.7} flatShading />
          </mesh>
          {/* Dome roof - gold tint hemisphere */}
          <mesh position={[0, 0.55, 0]} castShadow>
            <sphereGeometry args={[0.28, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#b8860b" roughness={0.4} flatShading />
          </mesh>
          {/* Book stack - 3 thin stacked boxes on right side */}
          <mesh position={[0.35, 0.08, 0.1]} castShadow>
            <boxGeometry args={[0.1, 0.03, 0.12]} />
            <meshStandardMaterial color="#7c2d12" roughness={0.8} flatShading />
          </mesh>
          <mesh position={[0.35, 0.12, 0.1]} castShadow>
            <boxGeometry args={[0.12, 0.03, 0.1]} />
            <meshStandardMaterial color="#1e3a5f" roughness={0.8} flatShading />
          </mesh>
          <mesh position={[0.35, 0.16, 0.1]} castShadow>
            <boxGeometry args={[0.09, 0.03, 0.11]} />
            <meshStandardMaterial color="#365314" roughness={0.8} flatShading />
          </mesh>
          {/* Open book on pedestal at entrance */}
          <mesh position={[0, 0.06, 0.3]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.12, 6]} />
            <meshStandardMaterial color="#a8a29e" roughness={0.7} flatShading />
          </mesh>
          <mesh position={[-0.03, 0.14, 0.3]} rotation={[0, 0, -0.2]} castShadow>
            <boxGeometry args={[0.08, 0.01, 0.06]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.6} flatShading />
          </mesh>
          <mesh position={[0.03, 0.14, 0.3]} rotation={[0, 0, 0.2]} castShadow>
            <boxGeometry args={[0.08, 0.01, 0.06]} />
            <meshStandardMaterial color="#fef3c7" roughness={0.6} flatShading />
          </mesh>
        </group>
      );
    case "intelligence_post":
      return (
        <group position={[wx, baseY, wz]}>
          {/* Tall narrow tower - dark stone */}
          <mesh position={[0, 0.4, 0]} castShadow>
            <boxGeometry args={[0.3, 0.8, 0.3]} />
            <meshStandardMaterial color="#374151" roughness={0.8} flatShading />
          </mesh>
          {/* Pointed roof - dark cone */}
          <mesh position={[0, 0.9, 0]} castShadow>
            <coneGeometry args={[0.22, 0.35, 4]} />
            <meshStandardMaterial color="#1f2937" roughness={0.9} flatShading />
          </mesh>
          {/* Window slits - thin bright rectangles */}
          <mesh position={[0, 0.55, 0.155]}>
            <boxGeometry args={[0.04, 0.1, 0.01]} />
            <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.3} flatShading />
          </mesh>
          <mesh position={[0, 0.35, 0.155]}>
            <boxGeometry args={[0.04, 0.1, 0.01]} />
            <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.3} flatShading />
          </mesh>
          <mesh position={[0.155, 0.45, 0]}>
            <boxGeometry args={[0.01, 0.1, 0.04]} />
            <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.3} flatShading />
          </mesh>
          {/* Observation platform - wider flat box near top */}
          <mesh position={[0, 0.72, 0]} castShadow>
            <boxGeometry args={[0.4, 0.04, 0.4]} />
            <meshStandardMaterial color="#4b5563" roughness={0.8} flatShading />
          </mesh>
        </group>
      );
    case "forge":
      return (
        <group position={[wx, baseY, wz]}>
          {/* Stone furnace body */}
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.5, 0.5, 0.5]} />
            <meshStandardMaterial color="#44403c" roughness={0.9} flatShading />
          </mesh>
          {/* Tall chimney on back side */}
          <mesh position={[-0.15, 0.55, -0.2]} castShadow>
            <cylinderGeometry args={[0.06, 0.08, 0.6, 6]} />
            <meshStandardMaterial color="#292524" roughness={0.9} flatShading />
          </mesh>
          {/* Glowing opening on front */}
          <mesh position={[0, 0.18, 0.255]}>
            <boxGeometry args={[0.18, 0.15, 0.02]} />
            <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.5} flatShading />
          </mesh>
          {/* Anvil beside - base */}
          <mesh position={[0.35, 0.06, 0.15]} castShadow>
            <boxGeometry args={[0.12, 0.12, 0.1]} />
            <meshStandardMaterial color="#1c1917" roughness={0.8} flatShading />
          </mesh>
          {/* Anvil - top (wider) */}
          <mesh position={[0.35, 0.14, 0.15]} castShadow>
            <boxGeometry args={[0.18, 0.04, 0.12]} />
            <meshStandardMaterial color="#292524" roughness={0.7} flatShading />
          </mesh>
        </group>
      );
    case "workshop":
      return (
        <group position={[wx, baseY, wz]}>
          {/* 4 poles at corners */}
          {[[-0.3, 0.2, -0.25], [-0.3, 0.2, 0.25], [0.3, 0.2, -0.25], [0.3, 0.2, 0.25]].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]} castShadow>
              <cylinderGeometry args={[0.025, 0.025, 0.4, 4]} />
              <meshStandardMaterial color="#92400e" roughness={0.9} flatShading />
            </mesh>
          ))}
          {/* Flat roof */}
          <mesh position={[0, 0.42, 0]} castShadow>
            <boxGeometry args={[0.7, 0.03, 0.6]} />
            <meshStandardMaterial color="#92400e" roughness={0.8} flatShading />
          </mesh>
          {/* Workbench - long table */}
          <mesh position={[0, 0.14, 0]} castShadow>
            <boxGeometry args={[0.55, 0.08, 0.3]} />
            <meshStandardMaterial color="#d6d3d1" roughness={0.7} flatShading />
          </mesh>
          {/* Table legs */}
          {[[-0.22, 0.05, -0.1], [-0.22, 0.05, 0.1], [0.22, 0.05, -0.1], [0.22, 0.05, 0.1]].map(([x, y, z], i) => (
            <mesh key={`leg-${i}`} position={[x, y, z]} castShadow>
              <boxGeometry args={[0.03, 0.1, 0.03]} />
              <meshStandardMaterial color="#92400e" roughness={0.9} flatShading />
            </mesh>
          ))}
          {/* Tool shapes on table */}
          <mesh position={[-0.1, 0.2, 0]} castShadow>
            <boxGeometry args={[0.04, 0.06, 0.04]} />
            <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
          </mesh>
          <mesh position={[0.1, 0.2, 0.05]} rotation={[0, 0, Math.PI / 4]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.12, 4]} />
            <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
          </mesh>
          {/* Gear/wheel on side */}
          <mesh position={[0.36, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.08, 0.08, 0.02, 8]} />
            <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
          </mesh>
        </group>
      );
    case "armory":
      return (
        <group position={[wx, baseY, wz]}>
          {/* Reinforced building - dark iron */}
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.6, 0.5, 0.5]} />
            <meshStandardMaterial color="#374151" roughness={0.8} flatShading />
          </mesh>
          {/* Flat reinforced roof */}
          <mesh position={[0, 0.52, 0]} castShadow>
            <boxGeometry args={[0.65, 0.04, 0.55]} />
            <meshStandardMaterial color="#1f2937" roughness={0.9} flatShading />
          </mesh>
          {/* Metal door on front */}
          <mesh position={[0, 0.18, 0.255]}>
            <boxGeometry args={[0.16, 0.28, 0.02]} />
            <meshStandardMaterial color="#1c1917" roughness={1} flatShading />
          </mesh>
          {/* Weapon rack on right side - crossed cylinders */}
          <mesh position={[0.305, 0.3, 0]} rotation={[0, 0, Math.PI / 5]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 0.35, 4]} />
            <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
          </mesh>
          <mesh position={[0.305, 0.3, 0]} rotation={[0, 0, -Math.PI / 5]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 0.35, 4]} />
            <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
          </mesh>
          <mesh position={[0.305, 0.3, 0.1]} rotation={[0, 0, Math.PI / 6]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 0.3, 4]} />
            <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
          </mesh>
          {/* Shield on front - flat cylinder */}
          <mesh position={[-0.15, 0.35, 0.26]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 0.02, 8]} />
            <meshStandardMaterial color="#b91c1c" roughness={0.6} flatShading />
          </mesh>
        </group>
      );
    case "siege_workshop":
      return (
        <group position={[wx, baseY, wz]}>
          {/* Large building - dark wood */}
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.8, 0.5, 0.7]} />
            <meshStandardMaterial color="#5c3a1e" roughness={0.8} flatShading />
          </mesh>
          {/* Flat roof */}
          <mesh position={[0, 0.52, 0]} castShadow>
            <boxGeometry args={[0.85, 0.04, 0.75]} />
            <meshStandardMaterial color="#3b1f0e" roughness={0.9} flatShading />
          </mesh>
          {/* Open front - darker recess */}
          <mesh position={[0, 0.2, 0.34]}>
            <boxGeometry args={[0.4, 0.35, 0.05]} />
            <meshStandardMaterial color="#1c1917" roughness={1} flatShading />
          </mesh>
          {/* Catapult arm - angled thin box inside */}
          <mesh position={[0, 0.32, 0.28]} rotation={[0, 0, -Math.PI / 5]} castShadow>
            <boxGeometry args={[0.04, 0.35, 0.04]} />
            <meshStandardMaterial color="#92400e" roughness={0.8} flatShading />
          </mesh>
          {/* Catapult base */}
          <mesh position={[0, 0.1, 0.28]} castShadow>
            <boxGeometry args={[0.18, 0.08, 0.15]} />
            <meshStandardMaterial color="#78716c" roughness={0.7} flatShading />
          </mesh>
          {/* Wheels on left side */}
          <mesh position={[-0.42, 0.1, -0.15]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.08, 0.08, 0.03, 8]} />
            <meshStandardMaterial color="#57534e" roughness={0.7} flatShading />
          </mesh>
          <mesh position={[-0.42, 0.1, 0.15]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.08, 0.08, 0.03, 8]} />
            <meshStandardMaterial color="#57534e" roughness={0.7} flatShading />
          </mesh>
          {/* Rope detail - thin draped cylinder */}
          <mesh position={[0.2, 0.35, 0.2]} rotation={[0.3, 0, 0.5]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.25, 4]} />
            <meshStandardMaterial color="#92400e" roughness={1} flatShading />
          </mesh>
        </group>
      );
    default:
      return null;
  }
}
