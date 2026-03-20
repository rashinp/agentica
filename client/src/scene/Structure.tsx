import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Mesh, Group } from "three";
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
          {/* Cream/white walls */}
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.5, 0.5, 0.5]} />
            <meshStandardMaterial color="#f5f0e1" roughness={0.8} flatShading />
          </mesh>
          {/* Timber frame lines — horizontal beams */}
          {[0.15, 0.35].map((y, i) => (
            <mesh key={`hbeam-${i}`} position={[0, y, 0.255]} castShadow>
              <boxGeometry args={[0.52, 0.03, 0.02]} />
              <meshStandardMaterial color="#6d4c41" roughness={0.9} flatShading />
            </mesh>
          ))}
          {/* Timber frame — vertical beams on front */}
          {[-0.2, 0.2].map((x, i) => (
            <mesh key={`vbeam-${i}`} position={[x, 0.25, 0.255]} castShadow>
              <boxGeometry args={[0.03, 0.5, 0.02]} />
              <meshStandardMaterial color="#6d4c41" roughness={0.9} flatShading />
            </mesh>
          ))}
          {/* Warm red/brown thatched roof — wider cone */}
          <mesh position={[0, 0.65, 0]} castShadow>
            <coneGeometry args={[0.48, 0.4, 4]} />
            <meshStandardMaterial color="#bf360c" roughness={0.9} flatShading />
          </mesh>
          {/* Chimney */}
          <mesh position={[0.15, 0.75, -0.1]} castShadow>
            <boxGeometry args={[0.08, 0.2, 0.08]} />
            <meshStandardMaterial color="#795548" roughness={0.9} flatShading />
          </mesh>
          {/* Smoke puffs above chimney */}
          {[0.88, 0.95, 1.04].map((y, i) => (
            <mesh key={`smoke-${i}`} position={[0.15 + i * 0.02, y, -0.1]}>
              <sphereGeometry args={[0.025 + i * 0.008, 5, 4]} />
              <meshStandardMaterial color="#bdbdbd" transparent opacity={0.5 - i * 0.12} flatShading />
            </mesh>
          ))}
          {/* Window — bright yellow emissive square */}
          <mesh position={[-0.05, 0.3, 0.256]}>
            <boxGeometry args={[0.08, 0.08, 0.01]} />
            <meshStandardMaterial color="#ffee58" emissive="#ffee58" emissiveIntensity={0.4} flatShading />
          </mesh>
          {/* Door */}
          <mesh position={[0.1, 0.15, 0.256]}>
            <boxGeometry args={[0.1, 0.2, 0.01]} />
            <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
          </mesh>
          {/* Small fence around — 4 posts + rails */}
          {[
            [-0.4, 0.06, -0.4], [-0.4, 0.06, 0.4], [0.4, 0.06, -0.4], [0.4, 0.06, 0.4],
          ].map(([x, y, z], i) => (
            <mesh key={`fpost-${i}`} position={[x, y, z]} castShadow>
              <boxGeometry args={[0.03, 0.12, 0.03]} />
              <meshStandardMaterial color="#8d6e63" roughness={0.9} flatShading />
            </mesh>
          ))}
          {/* Fence rails */}
          <mesh position={[0, 0.06, 0.4]} castShadow>
            <boxGeometry args={[0.8, 0.02, 0.02]} />
            <meshStandardMaterial color="#8d6e63" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[0, 0.06, -0.4]} castShadow>
            <boxGeometry args={[0.8, 0.02, 0.02]} />
            <meshStandardMaterial color="#8d6e63" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[-0.4, 0.06, 0]} castShadow>
            <boxGeometry args={[0.02, 0.02, 0.8]} />
            <meshStandardMaterial color="#8d6e63" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[0.4, 0.06, 0]} castShadow>
            <boxGeometry args={[0.02, 0.02, 0.8]} />
            <meshStandardMaterial color="#8d6e63" roughness={0.9} flatShading />
          </mesh>
        </group>
      );
    case "farm":
      return (
        <group position={[wx, baseY, wz]}>
          {/* Multiple crop rows — alternating shades, animated sway */}
          {[-0.35, -0.25, -0.15, -0.05, 0.05, 0.15, 0.25, 0.35].map((z, i) => (
            <SwayingCropRow key={`crop-${i}`} z={z} index={i} />
          ))}
          {/* Scarecrow — pole */}
          <mesh position={[0.4, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.015, 0.015, 0.4, 4]} />
            <meshStandardMaterial color="#795548" roughness={0.9} flatShading />
          </mesh>
          {/* Scarecrow — cross arm */}
          <mesh position={[0.4, 0.32, 0]} castShadow>
            <boxGeometry args={[0.03, 0.03, 0.22]} />
            <meshStandardMaterial color="#795548" roughness={0.9} flatShading />
          </mesh>
          {/* Scarecrow — hat */}
          <mesh position={[0.4, 0.42, 0]} castShadow>
            <coneGeometry args={[0.06, 0.08, 4]} />
            <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
          </mesh>
          {/* Scarecrow — head */}
          <mesh position={[0.4, 0.37, 0]} castShadow>
            <sphereGeometry args={[0.035, 5, 4]} />
            <meshStandardMaterial color="#d7ccc8" roughness={0.8} flatShading />
          </mesh>
          {/* Wooden fence border */}
          {[
            [0, 0.04, 0.45], [0, 0.04, -0.45],
          ].map(([x, y, z], i) => (
            <mesh key={`ffence-${i}`} position={[x, y, z]} castShadow>
              <boxGeometry args={[0.8, 0.06, 0.03]} />
              <meshStandardMaterial color="#795548" roughness={0.9} flatShading />
            </mesh>
          ))}
          {[
            [0.4, 0.04, 0], [-0.4, 0.04, 0],
          ].map(([x, y, z], i) => (
            <mesh key={`sfence-${i}`} position={[x, y, z]} castShadow>
              <boxGeometry args={[0.03, 0.06, 0.9]} />
              <meshStandardMaterial color="#795548" roughness={0.9} flatShading />
            </mesh>
          ))}
          {/* Water trough — small blue box */}
          <mesh position={[-0.35, 0.04, -0.35]} castShadow>
            <boxGeometry args={[0.12, 0.06, 0.08]} />
            <meshStandardMaterial color="#4fc3f7" roughness={0.5} flatShading />
          </mesh>
        </group>
      );
    case "mine":
      return (
        <group position={[wx, baseY, wz]}>
          {/* Grey stone entrance — arch shape (two pillars + top) */}
          <mesh position={[-0.15, 0.2, 0.2]} castShadow>
            <boxGeometry args={[0.08, 0.4, 0.12]} />
            <meshStandardMaterial color="#9e9e9e" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[0.15, 0.2, 0.2]} castShadow>
            <boxGeometry args={[0.08, 0.4, 0.12]} />
            <meshStandardMaterial color="#9e9e9e" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[0, 0.42, 0.2]} castShadow>
            <boxGeometry args={[0.38, 0.08, 0.12]} />
            <meshStandardMaterial color="#9e9e9e" roughness={0.9} flatShading />
          </mesh>
          {/* Dark tunnel opening */}
          <mesh position={[0, 0.2, 0.2]}>
            <boxGeometry args={[0.22, 0.32, 0.05]} />
            <meshStandardMaterial color="#1a1a1a" roughness={1} flatShading />
          </mesh>
          {/* Mine cart on tracks */}
          <mesh position={[0, 0.06, 0.4]} castShadow>
            <boxGeometry args={[0.12, 0.08, 0.1]} />
            <meshStandardMaterial color="#795548" roughness={0.8} flatShading />
          </mesh>
          {/* Cart wheels */}
          <mesh position={[-0.06, 0.02, 0.4]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, 0.02, 6]} />
            <meshStandardMaterial color="#616161" roughness={0.6} flatShading />
          </mesh>
          <mesh position={[0.06, 0.02, 0.4]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, 0.02, 6]} />
            <meshStandardMaterial color="#616161" roughness={0.6} flatShading />
          </mesh>
          {/* Tracks — two thin rails */}
          <mesh position={[-0.06, 0.01, 0.35]} castShadow>
            <boxGeometry args={[0.02, 0.01, 0.3]} />
            <meshStandardMaterial color="#616161" roughness={0.7} flatShading />
          </mesh>
          <mesh position={[0.06, 0.01, 0.35]} castShadow>
            <boxGeometry args={[0.02, 0.01, 0.3]} />
            <meshStandardMaterial color="#616161" roughness={0.7} flatShading />
          </mesh>
          {/* Pile of rocks beside entrance */}
          {[
            [-0.3, 0.04, 0.25, 0.06],
            [-0.28, 0.04, 0.18, 0.05],
            [-0.35, 0.04, 0.2, 0.04],
            [-0.3, 0.09, 0.22, 0.04],
          ].map(([x, y, z, s], i) => (
            <mesh key={`rock-${i}`} position={[x, y, z]} castShadow>
              <icosahedronGeometry args={[s, 0]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#8d6e63" : "#9e9e9e"} roughness={0.9} flatShading />
            </mesh>
          ))}
          {/* Support timber beams — X pattern */}
          <mesh position={[0, 0.25, 0.15]} rotation={[0, 0, Math.PI / 4]} castShadow>
            <boxGeometry args={[0.03, 0.35, 0.03]} />
            <meshStandardMaterial color="#6d4c41" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[0, 0.25, 0.15]} rotation={[0, 0, -Math.PI / 4]} castShadow>
            <boxGeometry args={[0.03, 0.35, 0.03]} />
            <meshStandardMaterial color="#6d4c41" roughness={0.9} flatShading />
          </mesh>
        </group>
      );
    case "sawmill":
      return (
        <group position={[wx, baseY, wz]}>
          {/* Large wooden building */}
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.65, 0.5, 0.5]} />
            <meshStandardMaterial color="#a1887f" roughness={0.8} flatShading />
          </mesh>
          {/* Pitched roof */}
          <mesh position={[0, 0.58, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.48, 0.25, 4]} />
            <meshStandardMaterial color="#6d4c41" roughness={0.9} flatShading />
          </mesh>
          {/* Spinning saw blade — animated via SawBlade component */}
          <SawBlade position={[0.38, 0.35, 0]} />
          {/* Log pile on one side — horizontal cylinders */}
          {[
            [-0.4, 0.04, -0.15], [-0.4, 0.04, -0.05], [-0.4, 0.04, 0.05],
            [-0.4, 0.12, -0.1], [-0.4, 0.12, 0.0],
          ].map(([x, y, z], i) => (
            <mesh key={`log-${i}`} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.035, 0.035, 0.2, 5]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#6d4c41" : "#5d4037"} roughness={0.9} flatShading />
            </mesh>
          ))}
          {/* Sawdust pile — small tan pyramid */}
          <mesh position={[0.35, 0.04, 0.3]} castShadow>
            <coneGeometry args={[0.08, 0.08, 5]} />
            <meshStandardMaterial color="#d7ccc8" roughness={1} flatShading />
          </mesh>
          {/* Water wheel on the side — animated */}
          <WaterWheel position={[-0.35, 0.2, 0.28]} />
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
          {/* Thick stone wall — darker base, lighter top */}
          <mesh position={[0, 0.2, 0]} castShadow>
            <boxGeometry args={[0.9, 0.4, 0.25]} />
            <meshStandardMaterial color="#616161" roughness={0.95} flatShading />
          </mesh>
          <mesh position={[0, 0.45, 0]} castShadow>
            <boxGeometry args={[0.9, 0.15, 0.25]} />
            <meshStandardMaterial color="#78909c" roughness={0.9} flatShading />
          </mesh>
          {/* Battlements / crenellations — alternating tall/short boxes on top */}
          {[-0.35, -0.15, 0.05, 0.25].map((x, i) => (
            <mesh key={`cren-${i}`} position={[x, 0.58, 0]} castShadow>
              <boxGeometry args={[0.12, i % 2 === 0 ? 0.12 : 0.06, 0.26]} />
              <meshStandardMaterial color="#90a4ae" roughness={0.9} flatShading />
            </mesh>
          ))}
          {/* Arrow slit — thin dark rectangle */}
          <mesh position={[0, 0.3, 0.13]}>
            <boxGeometry args={[0.03, 0.12, 0.01]} />
            <meshStandardMaterial color="#1a1a1a" roughness={1} flatShading />
          </mesh>
          <mesh position={[-0.25, 0.3, 0.13]}>
            <boxGeometry args={[0.03, 0.12, 0.01]} />
            <meshStandardMaterial color="#1a1a1a" roughness={1} flatShading />
          </mesh>
        </group>
      );
    case "port":
      return (
        <group position={[wx, baseY, wz]}>
          {/* Wooden dock — extending outward */}
          <mesh position={[0, 0.12, 0.15]} castShadow>
            <boxGeometry args={[0.6, 0.04, 0.7]} />
            <meshStandardMaterial color="#8d6e63" roughness={0.8} flatShading />
          </mesh>
          {/* Support posts */}
          {[
            [-0.25, 0.05, -0.1], [0.25, 0.05, -0.1],
            [-0.25, 0.05, 0.3], [0.25, 0.05, 0.3],
          ].map(([x, y, z], i) => (
            <mesh key={`dpost-${i}`} position={[x, y, z]} castShadow>
              <cylinderGeometry args={[0.03, 0.03, 0.2, 5]} />
              <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
            </mesh>
          ))}
          {/* Mooring posts with rope detail */}
          {[[-0.3, 0.18, 0.45], [0.3, 0.18, 0.45]].map(([x, y, z], i) => (
            <group key={`moor-${i}`} position={[x, y, z]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.03, 0.04, 0.1, 5]} />
                <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
              </mesh>
              {/* Rope coil */}
              <mesh position={[0, 0.02, 0]}>
                <cylinderGeometry args={[0.045, 0.045, 0.02, 8]} />
                <meshStandardMaterial color="#a1887f" roughness={1} flatShading />
              </mesh>
            </group>
          ))}
          {/* Animated bobbing boat */}
          <BobbingBoat />
          {/* Crane/hoist */}
          <mesh position={[0.25, 0.35, -0.05]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, 0.45, 5]} />
            <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[0.1, 0.56, -0.05]} castShadow>
            <boxGeometry args={[0.3, 0.03, 0.03]} />
            <meshStandardMaterial color="#795548" roughness={0.8} flatShading />
          </mesh>
          {/* Rope from crane */}
          <mesh position={[-0.02, 0.4, -0.05]} castShadow>
            <cylinderGeometry args={[0.008, 0.008, 0.3, 4]} />
            <meshStandardMaterial color="#a1887f" roughness={1} flatShading />
          </mesh>
          {/* Stacked barrels */}
          {[
            [-0.2, 0.18, -0.15], [-0.08, 0.18, -0.15],
          ].map(([x, y, z], i) => (
            <mesh key={`barrel-${i}`} position={[x, y, z]} castShadow>
              <cylinderGeometry args={[0.05, 0.05, 0.1, 6]} />
              <meshStandardMaterial color={i === 0 ? "#795548" : "#6d4c41"} roughness={0.9} flatShading />
            </mesh>
          ))}
          {/* Crate */}
          <mesh position={[0.05, 0.17, -0.15]} castShadow>
            <boxGeometry args={[0.1, 0.1, 0.1]} />
            <meshStandardMaterial color="#a1887f" roughness={0.8} flatShading />
          </mesh>
          {/* Lighthouse element — small tower with emissive top */}
          <mesh position={[-0.35, 0.3, -0.2]} castShadow>
            <cylinderGeometry args={[0.04, 0.06, 0.35, 6]} />
            <meshStandardMaterial color="#eceff1" roughness={0.7} flatShading />
          </mesh>
          <mesh position={[-0.35, 0.5, -0.2]}>
            <sphereGeometry args={[0.04, 5, 4]} />
            <meshStandardMaterial color="#ffee58" emissive="#ffee58" emissiveIntensity={0.6} flatShading />
          </mesh>
        </group>
      );
    case "barracks":
      return (
        <group position={[wx, baseY, wz]}>
          {/* Main building — stone walls */}
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.65, 0.5, 0.55]} />
            <meshStandardMaterial color="#78909c" roughness={0.85} flatShading />
          </mesh>
          {/* Flat roof */}
          <mesh position={[0, 0.52, 0]} castShadow>
            <boxGeometry args={[0.7, 0.03, 0.6]} />
            <meshStandardMaterial color="#546e7a" roughness={0.9} flatShading />
          </mesh>
          {/* Red banner/flag on pole (uses agent color) */}
          <mesh position={[0.25, 0.78, 0]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.5, 4]} />
            <meshStandardMaterial color="#78909c" roughness={0.5} flatShading />
          </mesh>
          <mesh position={[0.33, 0.93, 0]} castShadow>
            <boxGeometry args={[0.14, 0.12, 0.01]} />
            <meshStandardMaterial color={color} roughness={0.6} flatShading />
          </mesh>
          {/* Weapon rack — crossed spears */}
          <mesh position={[0, 0.3, 0.285]} rotation={[0, 0, Math.PI / 6]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 0.4, 4]} />
            <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
          </mesh>
          <mesh position={[0, 0.3, 0.285]} rotation={[0, 0, -Math.PI / 6]} castShadow>
            <cylinderGeometry args={[0.012, 0.012, 0.4, 4]} />
            <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
          </mesh>
          {/* Spear tips */}
          <mesh position={[0.1, 0.47, 0.285]} castShadow>
            <coneGeometry args={[0.02, 0.04, 4]} />
            <meshStandardMaterial color="#90a4ae" roughness={0.4} flatShading />
          </mesh>
          <mesh position={[-0.1, 0.47, 0.285]} castShadow>
            <coneGeometry args={[0.02, 0.04, 4]} />
            <meshStandardMaterial color="#90a4ae" roughness={0.4} flatShading />
          </mesh>
          {/* Training dummy — pole */}
          <mesh position={[-0.45, 0.2, 0.15]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.35, 4]} />
            <meshStandardMaterial color="#8d6e63" roughness={0.9} flatShading />
          </mesh>
          {/* Training dummy — cross arm */}
          <mesh position={[-0.45, 0.3, 0.15]} castShadow>
            <boxGeometry args={[0.03, 0.03, 0.18]} />
            <meshStandardMaterial color="#8d6e63" roughness={0.9} flatShading />
          </mesh>
          {/* Training dummy — head */}
          <mesh position={[-0.45, 0.42, 0.15]} castShadow>
            <sphereGeometry args={[0.04, 5, 4]} />
            <meshStandardMaterial color="#d7ccc8" roughness={0.7} flatShading />
          </mesh>
          {/* Guard tower — small lookout platform */}
          <mesh position={[-0.28, 0.6, -0.2]} castShadow>
            <boxGeometry args={[0.2, 0.04, 0.2]} />
            <meshStandardMaterial color="#607d8b" roughness={0.85} flatShading />
          </mesh>
          {/* Guard tower post */}
          <mesh position={[-0.28, 0.4, -0.2]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, 0.4, 4]} />
            <meshStandardMaterial color="#546e7a" roughness={0.9} flatShading />
          </mesh>
          {/* Torch brackets — small emissive orange */}
          {[
            [0.335, 0.35, 0.15], [0.335, 0.35, -0.15],
          ].map(([x, y, z], i) => (
            <mesh key={`torch-${i}`} position={[x, y, z]}>
              <sphereGeometry args={[0.025, 4, 4]} />
              <meshStandardMaterial color="#ff8f00" emissive="#ff8f00" emissiveIntensity={0.5} flatShading />
            </mesh>
          ))}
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
          {[[-0.3, 0.22, -0.22], [-0.3, 0.22, 0.22], [0.3, 0.22, -0.22], [0.3, 0.22, 0.22]].map(([x, y, z], i) => (
            <mesh key={`pole-${i}`} position={[x, y, z]} castShadow>
              <cylinderGeometry args={[0.02, 0.02, 0.44, 4]} />
              <meshStandardMaterial color="#795548" roughness={0.9} flatShading />
            </mesh>
          ))}
          {/* Colorful striped canopy — red + cream stripes */}
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[0.72, 0.03, 0.52]} />
            <meshStandardMaterial color="#c62828" roughness={0.7} flatShading />
          </mesh>
          {/* Cream stripes on canopy */}
          {[-0.2, 0, 0.2].map((x, i) => (
            <mesh key={`stripe-${i}`} position={[x, 0.448, 0]}>
              <boxGeometry args={[0.12, 0.01, 0.52]} />
              <meshStandardMaterial color="#fff8e1" roughness={0.7} flatShading />
            </mesh>
          ))}
          {/* Display tables */}
          <mesh position={[-0.1, 0.15, 0]} castShadow>
            <boxGeometry args={[0.35, 0.08, 0.3]} />
            <meshStandardMaterial color="#a1887f" roughness={0.7} flatShading />
          </mesh>
          <mesh position={[0.2, 0.15, 0]} castShadow>
            <boxGeometry args={[0.2, 0.08, 0.3]} />
            <meshStandardMaterial color="#8d6e63" roughness={0.7} flatShading />
          </mesh>
          {/* Colorful goods on tables */}
          <mesh position={[-0.18, 0.22, 0.05]} castShadow>
            <boxGeometry args={[0.06, 0.06, 0.06]} />
            <meshStandardMaterial color="#e53935" roughness={0.6} flatShading />
          </mesh>
          <mesh position={[-0.05, 0.22, -0.04]} castShadow>
            <sphereGeometry args={[0.035, 5, 4]} />
            <meshStandardMaterial color="#ffb300" roughness={0.6} flatShading />
          </mesh>
          <mesh position={[0.2, 0.22, 0.06]} castShadow>
            <boxGeometry args={[0.05, 0.05, 0.05]} />
            <meshStandardMaterial color="#43a047" roughness={0.6} flatShading />
          </mesh>
          <mesh position={[-0.1, 0.22, 0.08]} castShadow>
            <sphereGeometry args={[0.03, 5, 4]} />
            <meshStandardMaterial color="#7b1fa2" roughness={0.6} flatShading />
          </mesh>
          <mesh position={[0.15, 0.22, -0.06]} castShadow>
            <sphereGeometry args={[0.025, 5, 4]} />
            <meshStandardMaterial color="#ff7043" roughness={0.6} flatShading />
          </mesh>
          {/* Hanging lanterns — swaying animated emissive spheres */}
          <SwayingLantern position={[-0.15, 0.38, -0.15]} index={0} />
          <SwayingLantern position={[0.15, 0.38, 0.15]} index={1} />
          {/* Sign board */}
          <mesh position={[0.38, 0.3, 0]} castShadow>
            <boxGeometry args={[0.02, 0.18, 0.12]} />
            <meshStandardMaterial color="#795548" roughness={0.8} flatShading />
          </mesh>
          <mesh position={[0.38, 0.18, 0]} castShadow>
            <cylinderGeometry args={[0.015, 0.015, 0.12, 4]} />
            <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
          </mesh>
          {/* Barrels and crates */}
          <mesh position={[-0.35, 0.06, 0.15]} castShadow>
            <cylinderGeometry args={[0.04, 0.04, 0.1, 6]} />
            <meshStandardMaterial color="#6d4c41" roughness={0.9} flatShading />
          </mesh>
          <mesh position={[-0.35, 0.06, 0.0]} castShadow>
            <boxGeometry args={[0.08, 0.08, 0.08]} />
            <meshStandardMaterial color="#8d6e63" roughness={0.8} flatShading />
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

// ---------------------------------------------------------------------------
// Animated sub-components for sawmill
// ---------------------------------------------------------------------------

function SawBlade({ position }: { position: [number, number, number] }) {
  const meshRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = clock.getElapsedTime() * 3;
    }
  });

  return (
    <mesh ref={meshRef} position={position} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.14, 0.14, 0.02, 8]} />
      <meshStandardMaterial color="#90a4ae" metalness={0.5} roughness={0.3} flatShading />
    </mesh>
  );
}

function WaterWheel({ position }: { position: [number, number, number] }) {
  const meshRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.rotation.z = clock.getElapsedTime() * 0.8;
    }
  });

  return (
    <group position={position}>
      {/* Wheel rim */}
      <mesh ref={meshRef} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.12, 0.03, 8]} />
        <meshStandardMaterial color="#6d4c41" roughness={0.8} flatShading />
      </mesh>
      {/* Wheel center */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 0.04, 6]} />
        <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Animated sub-components for farm, market, port
// ---------------------------------------------------------------------------

function SwayingCropRow({ z, index }: { z: number; index: number }) {
  const meshRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      // Gentle sine wave sway on Z rotation
      const t = clock.getElapsedTime();
      meshRef.current.rotation.z = Math.sin(t * 1.5 + index * 0.6) * 0.04;
    }
  });

  return (
    <mesh ref={meshRef} position={[0, 0.06, z]} castShadow>
      <boxGeometry args={[0.6, 0.1, 0.07]} />
      <meshStandardMaterial
        color={index % 2 === 0 ? "#8bc34a" : "#689f38"}
        roughness={0.9}
        flatShading
      />
    </mesh>
  );
}

function SwayingLantern({ position, index }: { position: [number, number, number]; index: number }) {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      const t = clock.getElapsedTime();
      // Pendulum-like sway
      groupRef.current.rotation.z = Math.sin(t * 2 + index * Math.PI) * 0.12;
      groupRef.current.rotation.x = Math.cos(t * 1.5 + index * 1.2) * 0.06;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      <mesh>
        <sphereGeometry args={[0.025, 5, 4]} />
        <meshStandardMaterial color="#ffee58" emissive="#ffee58" emissiveIntensity={0.4} flatShading />
      </mesh>
    </group>
  );
}

function BobbingBoat() {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      const t = clock.getElapsedTime();
      // Gentle bobbing on water
      groupRef.current.position.y = -0.02 + Math.sin(t * 1.2) * 0.015;
      // Slight roll
      groupRef.current.rotation.z = Math.sin(t * 0.8) * 0.04;
      groupRef.current.rotation.x = Math.cos(t * 0.6) * 0.02;
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.02, 0.55]}>
      {/* Hull */}
      <mesh castShadow>
        <boxGeometry args={[0.15, 0.06, 0.25]} />
        <meshStandardMaterial color="#6d4c41" roughness={0.8} flatShading />
      </mesh>
      {/* Pointed bow */}
      <mesh position={[0, 0, 0.15]} rotation={[Math.PI / 6, 0, 0]} castShadow>
        <coneGeometry args={[0.06, 0.1, 4]} />
        <meshStandardMaterial color="#6d4c41" roughness={0.8} flatShading />
      </mesh>
    </group>
  );
}
