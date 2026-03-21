import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import type { Mesh, Group } from "three";

// ---------------------------------------------------------------------------
// Reusable: Ground shadow beneath structures
// ---------------------------------------------------------------------------
function GroundShadow({ radius = 0.4, opacity = 0.15 }: { radius?: number; opacity?: number }) {
  return (
    <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[radius, 8]} />
      <meshBasicMaterial color="#000000" transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// GameTree  -- multi-sphere canopy, tapered trunk, ground shadow
// ---------------------------------------------------------------------------
export function GameTree({
  position,
  height = 0.5,
  canopyColor = "#43a047",
  trunkColor = "#5d4037",
}: {
  position: [number, number, number];
  height?: number;
  canopyColor?: string;
  trunkColor?: string;
}) {
  const trunkH = height * 0.45;
  const canopyR = 0.12 + height * 0.12;

  return (
    <group position={position}>
      {/* Trunk -- tapered */}
      <mesh position={[0, trunkH / 2, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.055, trunkH, 6]} />
        <meshStandardMaterial color={trunkColor} roughness={0.9} flatShading />
      </mesh>
      {/* Main canopy sphere */}
      <mesh position={[0, trunkH + canopyR * 0.5, 0]} castShadow>
        <sphereGeometry args={[canopyR, 7, 6]} />
        <meshStandardMaterial color={canopyColor} roughness={0.85} flatShading />
      </mesh>
      {/* Secondary smaller canopy for volume */}
      <mesh position={[0.04, trunkH + canopyR * 1.0, 0.03]} castShadow>
        <sphereGeometry args={[canopyR * 0.65, 6, 5]} />
        <meshStandardMaterial color={canopyColor} roughness={0.85} flatShading />
      </mesh>
      {/* Third cluster for fullness */}
      <mesh position={[-0.03, trunkH + canopyR * 0.7, -0.04]} castShadow>
        <sphereGeometry args={[canopyR * 0.55, 5, 4]} />
        <meshStandardMaterial color={canopyColor} roughness={0.85} flatShading />
      </mesh>
      {/* Ground shadow */}
      <GroundShadow radius={canopyR * 1.5} opacity={0.12} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameHouse  -- detailed medieval cottage with timber framing, chimney, etc.
// ---------------------------------------------------------------------------
export function GameHouse({
  position,
  color: _color,
  elevation: _elevation,
}: {
  position: [number, number, number];
  color: string;
  elevation: number;
}) {
  return (
    <group position={position}>
      {/* Foundation -- slightly wider stone base */}
      <mesh position={[0, 0.04, 0]} castShadow>
        <boxGeometry args={[0.56, 0.08, 0.56]} />
        <meshStandardMaterial color="#a8a29e" roughness={0.95} flatShading />
      </mesh>
      {/* Walls -- cream with slight taper (wider at bottom) */}
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.5, 0.45, 0.5]} />
        <meshStandardMaterial color="#f5f0e1" roughness={0.8} flatShading />
      </mesh>
      {/* Horizontal timber beams -- front */}
      {[0.15, 0.3, 0.45].map((y, i) => (
        <mesh key={`hbeam-f-${i}`} position={[0, y, 0.255]} castShadow>
          <boxGeometry args={[0.52, 0.025, 0.018]} />
          <meshStandardMaterial color="#6d4c41" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Vertical timber beams -- front */}
      {[-0.2, 0, 0.2].map((x, i) => (
        <mesh key={`vbeam-f-${i}`} position={[x, 0.3, 0.255]} castShadow>
          <boxGeometry args={[0.025, 0.45, 0.018]} />
          <meshStandardMaterial color="#6d4c41" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Horizontal timber beams -- back */}
      {[0.15, 0.35].map((y, i) => (
        <mesh key={`hbeam-b-${i}`} position={[0, y, -0.255]} castShadow>
          <boxGeometry args={[0.52, 0.025, 0.018]} />
          <meshStandardMaterial color="#6d4c41" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Pitched roof -- two angled planes with overhang */}
      <mesh position={[-0.01, 0.58, 0.14]} rotation={[0.55, 0, 0]} castShadow>
        <boxGeometry args={[0.6, 0.02, 0.38]} />
        <meshStandardMaterial color="#bf360c" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[-0.01, 0.58, -0.14]} rotation={[-0.55, 0, 0]} castShadow>
        <boxGeometry args={[0.6, 0.02, 0.38]} />
        <meshStandardMaterial color="#bf360c" roughness={0.9} flatShading />
      </mesh>
      {/* Roof ridge cap */}
      <mesh position={[0, 0.66, 0]} castShadow>
        <boxGeometry args={[0.62, 0.03, 0.06]} />
        <meshStandardMaterial color="#8d4004" roughness={0.85} flatShading />
      </mesh>
      {/* Chimney */}
      <mesh position={[0.15, 0.72, -0.1]} castShadow>
        <boxGeometry args={[0.08, 0.18, 0.08]} />
        <meshStandardMaterial color="#795548" roughness={0.9} flatShading />
      </mesh>
      {/* Chimney cap */}
      <mesh position={[0.15, 0.82, -0.1]} castShadow>
        <boxGeometry args={[0.1, 0.02, 0.1]} />
        <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
      </mesh>
      {/* Smoke puffs -- ascending, fading */}
      {[0.86, 0.93, 1.02].map((y, i) => (
        <Float key={`smoke-${i}`} speed={1.5} floatIntensity={0.05} rotationIntensity={0}>
          <mesh position={[0.15 + i * 0.015, y, -0.1]}>
            <sphereGeometry args={[0.02 + i * 0.008, 5, 4]} />
            <meshStandardMaterial color="#bdbdbd" transparent opacity={0.45 - i * 0.12} flatShading depthWrite={false} />
          </mesh>
        </Float>
      ))}
      {/* Door -- dark wood */}
      <mesh position={[0.08, 0.16, 0.256]}>
        <boxGeometry args={[0.1, 0.22, 0.01]} />
        <meshStandardMaterial color="#4e342e" roughness={0.9} flatShading />
      </mesh>
      {/* Door handle */}
      <mesh position={[0.12, 0.16, 0.265]}>
        <sphereGeometry args={[0.01, 4, 4]} />
        <meshStandardMaterial color="#ffd54f" roughness={0.4} metalness={0.3} flatShading />
      </mesh>
      {/* Door light above */}
      <mesh position={[0.08, 0.3, 0.257]}>
        <boxGeometry args={[0.06, 0.04, 0.01]} />
        <meshStandardMaterial color="#ffee58" emissive="#ffee58" emissiveIntensity={0.35} flatShading />
      </mesh>
      {/* Windows -- emissive glow */}
      <mesh position={[-0.12, 0.32, 0.256]}>
        <boxGeometry args={[0.08, 0.08, 0.01]} />
        <meshStandardMaterial color="#ffee58" emissive="#ffee58" emissiveIntensity={0.4} flatShading />
      </mesh>
      {/* Window cross */}
      <mesh position={[-0.12, 0.32, 0.262]}>
        <boxGeometry args={[0.08, 0.008, 0.005]} />
        <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[-0.12, 0.32, 0.262]}>
        <boxGeometry args={[0.008, 0.08, 0.005]} />
        <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
      </mesh>
      {/* Side window */}
      <mesh position={[0.256, 0.32, 0.05]}>
        <boxGeometry args={[0.01, 0.07, 0.07]} />
        <meshStandardMaterial color="#ffee58" emissive="#ffee58" emissiveIntensity={0.3} flatShading />
      </mesh>
      {/* Flower box under front window */}
      <mesh position={[-0.12, 0.24, 0.28]} castShadow>
        <boxGeometry args={[0.1, 0.025, 0.03]} />
        <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
      </mesh>
      {/* Flowers in box */}
      {[-0.15, -0.12, -0.09].map((x, i) => (
        <mesh key={`flower-${i}`} position={[x, 0.27, 0.28]}>
          <sphereGeometry args={[0.015, 4, 4]} />
          <meshStandardMaterial
            color={["#e91e63", "#fdd835", "#e91e63"][i]}
            roughness={0.7}
            flatShading
          />
        </mesh>
      ))}
      {/* Front steps */}
      <mesh position={[0.08, 0.03, 0.33]} castShadow>
        <boxGeometry args={[0.14, 0.03, 0.08]} />
        <meshStandardMaterial color="#9e9e9e" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0.08, 0.01, 0.38]} castShadow>
        <boxGeometry args={[0.16, 0.02, 0.06]} />
        <meshStandardMaterial color="#9e9e9e" roughness={0.9} flatShading />
      </mesh>
      {/* Fence posts */}
      {[
        [-0.4, 0.08, -0.4], [-0.4, 0.08, 0.4],
        [0.4, 0.08, -0.4], [0.4, 0.08, 0.4],
        [0, 0.08, 0.4], [0, 0.08, -0.4],
      ].map(([x, y, z], i) => (
        <mesh key={`fpost-${i}`} position={[x, y, z]} castShadow>
          <boxGeometry args={[0.025, 0.14, 0.025]} />
          <meshStandardMaterial color="#8d6e63" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Fence rails */}
      {[
        [0, 0.08, 0.4, 0.8, 0.02, 0.018],
        [0, 0.08, -0.4, 0.8, 0.02, 0.018],
        [-0.4, 0.08, 0, 0.018, 0.02, 0.8],
        [0.4, 0.08, 0, 0.018, 0.02, 0.8],
      ].map(([x, y, z, sx, sy, sz], i) => (
        <mesh key={`frail-${i}`} position={[x, y, z]} castShadow>
          <boxGeometry args={[sx, sy, sz]} />
          <meshStandardMaterial color="#8d6e63" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Ground shadow */}
      <GroundShadow radius={0.45} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameFarm  -- crop rows, windmill, scarecrow, fence, water channel, hay bales
// ---------------------------------------------------------------------------
function WindmillBlade({ position }: { position: [number, number, number] }) {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.z = clock.getElapsedTime() * 0.6;
    }
  });

  return (
    <group position={position}>
      {/* Tower */}
      <mesh position={[0, 0.15, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.06, 0.3, 6]} />
        <meshStandardMaterial color="#d7ccc8" roughness={0.8} flatShading />
      </mesh>
      {/* Windmill cap */}
      <mesh position={[0, 0.32, 0]} castShadow>
        <coneGeometry args={[0.06, 0.06, 6]} />
        <meshStandardMaterial color="#795548" roughness={0.9} flatShading />
      </mesh>
      {/* Rotating blades */}
      <group ref={groupRef} position={[0, 0.28, 0.05]}>
        {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((rot, i) => (
          <mesh key={`blade-${i}`} rotation={[0, 0, rot]} position={[0, 0.08, 0]} castShadow>
            <boxGeometry args={[0.02, 0.14, 0.005]} />
            <meshStandardMaterial color="#a1887f" roughness={0.8} flatShading />
          </mesh>
        ))}
        {/* Hub */}
        <mesh>
          <sphereGeometry args={[0.015, 4, 4]} />
          <meshStandardMaterial color="#795548" roughness={0.7} flatShading />
        </mesh>
      </group>
    </group>
  );
}

function SwayingCropRow({ z, index }: { z: number; index: number }) {
  const meshRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      const t = clock.getElapsedTime();
      meshRef.current.rotation.z = Math.sin(t * 1.5 + index * 0.6) * 0.04;
    }
  });

  const greens = ["#8bc34a", "#689f38", "#7cb342", "#9ccc65"];

  return (
    <group>
      <mesh ref={meshRef} position={[0, 0.06, z]} castShadow>
        <boxGeometry args={[0.5, 0.08 + (index % 3) * 0.02, 0.05]} />
        <meshStandardMaterial
          color={greens[index % greens.length]}
          roughness={0.9}
          flatShading
        />
      </mesh>
      {/* Wheat heads on top for certain rows */}
      {index % 2 === 0 && (
        <mesh position={[0, 0.12, z]}>
          <boxGeometry args={[0.5, 0.03, 0.04]} />
          <meshStandardMaterial color="#fdd835" roughness={0.8} flatShading />
        </mesh>
      )}
    </group>
  );
}

export function GameFarm({
  position,
  elevation: _elevation,
}: {
  position: [number, number, number];
  elevation: number;
}) {
  return (
    <group position={position}>
      {/* Multiple crop rows */}
      {[-0.32, -0.22, -0.12, -0.02, 0.08, 0.18, 0.28].map((z, i) => (
        <SwayingCropRow key={`crop-${i}`} z={z} index={i} />
      ))}
      {/* Water channel between rows */}
      <mesh position={[0, 0.01, -0.07]} castShadow>
        <boxGeometry args={[0.5, 0.015, 0.04]} />
        <meshStandardMaterial color="#4fc3f7" roughness={0.3} metalness={0.1} flatShading />
      </mesh>
      {/* Windmill in corner */}
      <WindmillBlade position={[-0.35, 0, -0.3]} />
      {/* Scarecrow */}
      <group position={[0.35, 0, 0.25]}>
        {/* Pole */}
        <mesh position={[0, 0.18, 0]} castShadow>
          <cylinderGeometry args={[0.012, 0.012, 0.36, 4]} />
          <meshStandardMaterial color="#795548" roughness={0.9} flatShading />
        </mesh>
        {/* Cross arm */}
        <mesh position={[0, 0.3, 0]} castShadow>
          <boxGeometry args={[0.025, 0.025, 0.2]} />
          <meshStandardMaterial color="#795548" roughness={0.9} flatShading />
        </mesh>
        {/* Head */}
        <mesh position={[0, 0.38, 0]} castShadow>
          <sphereGeometry args={[0.03, 5, 4]} />
          <meshStandardMaterial color="#d7ccc8" roughness={0.8} flatShading />
        </mesh>
        {/* Hat */}
        <mesh position={[0, 0.42, 0]} castShadow>
          <coneGeometry args={[0.05, 0.06, 4]} />
          <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
        </mesh>
        {/* Hat brim */}
        <mesh position={[0, 0.395, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 0.01, 6]} />
          <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
        </mesh>
      </group>
      {/* Wooden fence border */}
      {[
        [0, 0.04, 0.4, 0.8, 0.05, 0.025],
        [0, 0.04, -0.4, 0.8, 0.05, 0.025],
        [0.4, 0.04, 0, 0.025, 0.05, 0.8],
        [-0.4, 0.04, 0, 0.025, 0.05, 0.8],
      ].map(([x, y, z, sx, sy, sz], i) => (
        <mesh key={`ffence-${i}`} position={[x, y, z]} castShadow>
          <boxGeometry args={[sx, sy, sz]} />
          <meshStandardMaterial color="#795548" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Hay bales */}
      {[
        [0.3, 0.04, -0.35],
        [0.35, 0.04, -0.28],
      ].map(([x, y, z], i) => (
        <mesh key={`hay-${i}`} position={[x, y, z]} rotation={[Math.PI / 2, 0, i * 0.5]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.06, 6]} />
          <meshStandardMaterial color="#daa520" roughness={0.95} flatShading />
        </mesh>
      ))}
      {/* Hay bale on top */}
      <mesh position={[0.32, 0.1, -0.32]} rotation={[Math.PI / 2, 0, 0.3]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 0.055, 6]} />
        <meshStandardMaterial color="#c8a415" roughness={0.95} flatShading />
      </mesh>
      {/* Ground shadow */}
      <GroundShadow radius={0.5} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameMarket  -- striped canopy, stalls, hanging goods, lanterns, barrels, cart
// ---------------------------------------------------------------------------
function SwayingLantern({ position, index }: { position: [number, number, number]; index: number }) {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      const t = clock.getElapsedTime();
      groupRef.current.rotation.z = Math.sin(t * 2 + index * Math.PI) * 0.12;
      groupRef.current.rotation.x = Math.cos(t * 1.5 + index * 1.2) * 0.06;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Lantern chain */}
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 0.04, 3]} />
        <meshStandardMaterial color="#78716c" roughness={0.7} flatShading />
      </mesh>
      {/* Lantern body */}
      <mesh>
        <boxGeometry args={[0.025, 0.03, 0.025]} />
        <meshStandardMaterial color="#ff8f00" emissive="#ff8f00" emissiveIntensity={0.6} flatShading />
      </mesh>
    </group>
  );
}

export function GameMarket({
  position,
  elevation: _elevation,
  color: _color,
}: {
  position: [number, number, number];
  elevation: number;
  color: string;
}) {
  return (
    <group position={position}>
      {/* 4 poles at corners */}
      {[[-0.3, 0.22, -0.22], [-0.3, 0.22, 0.22], [0.3, 0.22, -0.22], [0.3, 0.22, 0.22]].map(([x, y, z], i) => (
        <mesh key={`pole-${i}`} position={[x, y, z]} castShadow>
          <cylinderGeometry args={[0.02, 0.025, 0.44, 5]} />
          <meshStandardMaterial color="#795548" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Main canopy */}
      <mesh position={[0, 0.44, 0]} castShadow>
        <boxGeometry args={[0.72, 0.025, 0.52]} />
        <meshStandardMaterial color="#c62828" roughness={0.7} flatShading />
      </mesh>
      {/* Cream stripes on canopy */}
      {[-0.24, -0.08, 0.08, 0.24].map((x, i) => (
        <mesh key={`stripe-${i}`} position={[x, 0.448, 0]}>
          <boxGeometry args={[0.08, 0.01, 0.52]} />
          <meshStandardMaterial color="#fff8e1" roughness={0.7} flatShading />
        </mesh>
      ))}
      {/* Canopy fringe -- decorative triangles on edges */}
      {[-0.3, -0.15, 0, 0.15, 0.3].map((x, i) => (
        <mesh key={`fringe-${i}`} position={[x, 0.42, 0.27]} castShadow>
          <coneGeometry args={[0.03, 0.04, 3]} />
          <meshStandardMaterial color={i % 2 === 0 ? "#c62828" : "#fff8e1"} roughness={0.7} flatShading />
        </mesh>
      ))}
      {/* Display table 1 */}
      <mesh position={[-0.1, 0.15, 0]} castShadow>
        <boxGeometry args={[0.35, 0.06, 0.3]} />
        <meshStandardMaterial color="#a1887f" roughness={0.7} flatShading />
      </mesh>
      {/* Table legs */}
      {[[-0.25, 0.06, -0.12], [-0.25, 0.06, 0.12], [0.05, 0.06, -0.12], [0.05, 0.06, 0.12]].map(([x, y, z], i) => (
        <mesh key={`tleg1-${i}`} position={[x, y, z]} castShadow>
          <boxGeometry args={[0.02, 0.12, 0.02]} />
          <meshStandardMaterial color="#795548" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Display table 2 */}
      <mesh position={[0.22, 0.15, 0]} castShadow>
        <boxGeometry args={[0.18, 0.06, 0.25]} />
        <meshStandardMaterial color="#8d6e63" roughness={0.7} flatShading />
      </mesh>
      {/* Colorful goods on tables */}
      {([
        [-0.2, 0.2, 0.05, 0.04, "#e53935"],
        [-0.1, 0.2, -0.04, 0.03, "#ffb300"],
        [-0.0, 0.2, 0.06, 0.035, "#7b1fa2"],
        [0.2, 0.2, 0.04, 0.03, "#43a047"],
        [0.18, 0.2, -0.04, 0.025, "#ff7043"],
        [-0.15, 0.2, 0.08, 0.028, "#1565c0"],
      ] as [number, number, number, number, string][]).map(([x, y, z, s, c], i) => (
        <mesh key={`good-${i}`} position={[x, y, z]} castShadow>
          <sphereGeometry args={[s, 5, 4]} />
          <meshStandardMaterial color={c} roughness={0.6} flatShading />
        </mesh>
      ))}
      {/* Stacked crates on table */}
      <mesh position={[-0.22, 0.22, -0.06]} castShadow>
        <boxGeometry args={[0.05, 0.05, 0.05]} />
        <meshStandardMaterial color="#8d6e63" roughness={0.8} flatShading />
      </mesh>
      <mesh position={[-0.22, 0.27, -0.06]} castShadow>
        <boxGeometry args={[0.04, 0.04, 0.04]} />
        <meshStandardMaterial color="#a1887f" roughness={0.8} flatShading />
      </mesh>
      {/* Hanging lanterns at canopy corners */}
      <SwayingLantern position={[-0.2, 0.38, -0.18]} index={0} />
      <SwayingLantern position={[0.2, 0.38, 0.18]} index={1} />
      <SwayingLantern position={[-0.2, 0.38, 0.18]} index={2} />
      <SwayingLantern position={[0.2, 0.38, -0.18]} index={3} />
      {/* Rug/mat on ground */}
      <mesh position={[0, 0.005, 0.05]} rotation={[-Math.PI / 2, 0, 0.1]}>
        <planeGeometry args={[0.5, 0.35]} />
        <meshStandardMaterial color="#8e24aa" roughness={0.9} flatShading side={2} />
      </mesh>
      {/* Rug pattern stripe */}
      <mesh position={[0, 0.006, 0.05]} rotation={[-Math.PI / 2, 0, 0.1]}>
        <planeGeometry args={[0.4, 0.06]} />
        <meshStandardMaterial color="#fdd835" roughness={0.9} flatShading side={2} />
      </mesh>
      {/* Barrel cluster */}
      {[
        [-0.35, 0.055, 0.15, 0.04],
        [-0.35, 0.055, 0.04, 0.035],
        [-0.38, 0.055, 0.1, 0.03],
      ].map(([x, y, z, r], i) => (
        <mesh key={`barrel-${i}`} position={[x, y, z]} castShadow>
          <cylinderGeometry args={[r as number, r as number, 0.1, 6]} />
          <meshStandardMaterial color={i === 0 ? "#795548" : "#6d4c41"} roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Sign board on pole */}
      <mesh position={[0.38, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.012, 0.012, 0.2, 4]} />
        <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0.38, 0.35, 0]} castShadow>
        <boxGeometry args={[0.02, 0.12, 0.1]} />
        <meshStandardMaterial color="#795548" roughness={0.8} flatShading />
      </mesh>
      {/* Ground shadow */}
      <GroundShadow radius={0.5} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameBarracks  -- stone walls, watchtower, flag, training yard, weapon racks
// ---------------------------------------------------------------------------
function WavingFlag({ position, color }: { position: [number, number, number]; color: string }) {
  const meshRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      const t = clock.getElapsedTime();
      meshRef.current.rotation.z = Math.sin(t * 3) * 0.1;
      meshRef.current.rotation.x = Math.cos(t * 2.5) * 0.05;
    }
  });

  return (
    <group position={position}>
      {/* Pole */}
      <mesh position={[0, 0, 0]} castShadow>
        <cylinderGeometry args={[0.015, 0.015, 0.5, 4]} />
        <meshStandardMaterial color="#78909c" roughness={0.5} flatShading />
      </mesh>
      {/* Flag cloth */}
      <mesh ref={meshRef} position={[0.08, 0.2, 0]} castShadow>
        <boxGeometry args={[0.15, 0.1, 0.008]} />
        <meshStandardMaterial color={color} roughness={0.6} flatShading />
      </mesh>
      {/* Pole tip */}
      <mesh position={[0, 0.27, 0]} castShadow>
        <sphereGeometry args={[0.02, 4, 4]} />
        <meshStandardMaterial color="#ffd54f" roughness={0.4} metalness={0.3} flatShading />
      </mesh>
    </group>
  );
}

export function GameBarracks({
  position,
  elevation: _elevation,
  color,
}: {
  position: [number, number, number];
  elevation: number;
  color: string;
}) {
  return (
    <group position={position}>
      {/* Main building -- stone walls */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.65, 0.5, 0.55]} />
        <meshStandardMaterial color="#78909c" roughness={0.85} flatShading />
      </mesh>
      {/* Stone block lines (mortar) -- horizontal */}
      {[0.1, 0.2, 0.3, 0.4].map((y, i) => (
        <mesh key={`mortar-h-${i}`} position={[0, y, 0.276]}>
          <boxGeometry args={[0.66, 0.005, 0.005]} />
          <meshStandardMaterial color="#546e7a" roughness={1} flatShading />
        </mesh>
      ))}
      {/* Stone block lines -- vertical (alternating offset) */}
      {[-0.2, -0.05, 0.1, 0.25].map((x, i) => (
        <mesh key={`mortar-v-${i}`} position={[x, 0.25, 0.276]}>
          <boxGeometry args={[0.005, 0.5, 0.005]} />
          <meshStandardMaterial color="#546e7a" roughness={1} flatShading />
        </mesh>
      ))}
      {/* Flat roof */}
      <mesh position={[0, 0.52, 0]} castShadow>
        <boxGeometry args={[0.7, 0.03, 0.6]} />
        <meshStandardMaterial color="#546e7a" roughness={0.9} flatShading />
      </mesh>
      {/* Battlements on roof */}
      {[-0.3, -0.15, 0, 0.15, 0.3].map((x, i) => (
        i % 2 === 0 ? (
          <mesh key={`batt-${i}`} position={[x, 0.58, 0.27]} castShadow>
            <boxGeometry args={[0.1, 0.1, 0.04]} />
            <meshStandardMaterial color="#607d8b" roughness={0.9} flatShading />
          </mesh>
        ) : null
      ))}
      {/* Flag with agent color */}
      <WavingFlag position={[0.25, 0.55, 0]} color={color} />
      {/* Weapon rack -- crossed spears */}
      <mesh position={[0, 0.3, 0.285]} rotation={[0, 0, Math.PI / 6]} castShadow>
        <cylinderGeometry args={[0.01, 0.01, 0.4, 4]} />
        <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
      </mesh>
      <mesh position={[0, 0.3, 0.285]} rotation={[0, 0, -Math.PI / 6]} castShadow>
        <cylinderGeometry args={[0.01, 0.01, 0.4, 4]} />
        <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
      </mesh>
      {/* Spear tips */}
      <mesh position={[0.1, 0.47, 0.285]} castShadow>
        <coneGeometry args={[0.018, 0.04, 4]} />
        <meshStandardMaterial color="#90a4ae" roughness={0.4} metalness={0.4} flatShading />
      </mesh>
      <mesh position={[-0.1, 0.47, 0.285]} castShadow>
        <coneGeometry args={[0.018, 0.04, 4]} />
        <meshStandardMaterial color="#90a4ae" roughness={0.4} metalness={0.4} flatShading />
      </mesh>
      {/* Additional weapon rack on side */}
      <mesh position={[0.335, 0.3, 0.1]} rotation={[0, 0, Math.PI / 5]} castShadow>
        <cylinderGeometry args={[0.008, 0.008, 0.3, 4]} />
        <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
      </mesh>
      <mesh position={[0.335, 0.3, -0.1]} rotation={[0, 0, -Math.PI / 5]} castShadow>
        <cylinderGeometry args={[0.008, 0.008, 0.3, 4]} />
        <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
      </mesh>
      {/* Training dummy */}
      <group position={[-0.45, 0, 0.15]}>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.018, 0.35, 4]} />
          <meshStandardMaterial color="#8d6e63" roughness={0.9} flatShading />
        </mesh>
        <mesh position={[0, 0.3, 0]} castShadow>
          <boxGeometry args={[0.025, 0.025, 0.16]} />
          <meshStandardMaterial color="#8d6e63" roughness={0.9} flatShading />
        </mesh>
        <mesh position={[0, 0.42, 0]} castShadow>
          <sphereGeometry args={[0.035, 5, 4]} />
          <meshStandardMaterial color="#d7ccc8" roughness={0.7} flatShading />
        </mesh>
        {/* Target circle on dummy body */}
        <mesh position={[0, 0.25, 0.02]} rotation={[0, 0, 0]}>
          <circleGeometry args={[0.04, 6]} />
          <meshStandardMaterial color="#c62828" roughness={0.7} flatShading side={2} />
        </mesh>
      </group>
      {/* Guard tower -- small lookout platform */}
      <mesh position={[-0.28, 0.6, -0.2]} castShadow>
        <boxGeometry args={[0.2, 0.04, 0.2]} />
        <meshStandardMaterial color="#607d8b" roughness={0.85} flatShading />
      </mesh>
      <mesh position={[-0.28, 0.4, -0.2]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.4, 4]} />
        <meshStandardMaterial color="#546e7a" roughness={0.9} flatShading />
      </mesh>
      {/* Guard tower railing posts */}
      {[[-0.36, 0.66, -0.28], [-0.2, 0.66, -0.28], [-0.36, 0.66, -0.12], [-0.2, 0.66, -0.12]].map(([x, y, z], i) => (
        <mesh key={`grail-${i}`} position={[x, y, z]} castShadow>
          <boxGeometry args={[0.015, 0.08, 0.015]} />
          <meshStandardMaterial color="#546e7a" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Torch brackets with emissive glow */}
      {[
        [0.335, 0.38, 0.18],
        [0.335, 0.38, -0.18],
      ].map(([x, y, z], i) => (
        <group key={`torch-${i}`} position={[x, y, z]}>
          {/* Bracket arm */}
          <mesh>
            <boxGeometry args={[0.015, 0.015, 0.04]} />
            <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
          </mesh>
          {/* Flame */}
          <Float speed={4} floatIntensity={0.02} rotationIntensity={0}>
            <mesh position={[0, 0.02, 0]}>
              <sphereGeometry args={[0.02, 4, 4]} />
              <meshStandardMaterial color="#ff8f00" emissive="#ff8f00" emissiveIntensity={0.6} flatShading />
            </mesh>
          </Float>
        </group>
      ))}
      {/* Arrow slits on front */}
      {[-0.15, 0.15].map((x, i) => (
        <mesh key={`slit-${i}`} position={[x, 0.3, 0.277]}>
          <boxGeometry args={[0.025, 0.1, 0.01]} />
          <meshStandardMaterial color="#1a1a1a" roughness={1} flatShading />
        </mesh>
      ))}
      {/* Gate arch */}
      <mesh position={[0, 0.14, 0.277]}>
        <boxGeometry args={[0.12, 0.2, 0.01]} />
        <meshStandardMaterial color="#292524" roughness={1} flatShading />
      </mesh>
      <mesh position={[0, 0.26, 0.277]}>
        <boxGeometry args={[0.14, 0.03, 0.01]} />
        <meshStandardMaterial color="#44403c" roughness={1} flatShading />
      </mesh>
      {/* Ground shadow */}
      <GroundShadow radius={0.5} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GamePort  -- dock, pilings, ship, crane, crates, lighthouse, seagulls
// ---------------------------------------------------------------------------
function BobbingBoat() {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      const t = clock.getElapsedTime();
      groupRef.current.position.y = -0.02 + Math.sin(t * 1.2) * 0.015;
      groupRef.current.rotation.z = Math.sin(t * 0.8) * 0.04;
      groupRef.current.rotation.x = Math.cos(t * 0.6) * 0.02;
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.02, 0.55]}>
      {/* Hull */}
      <mesh castShadow>
        <boxGeometry args={[0.15, 0.06, 0.28]} />
        <meshStandardMaterial color="#6d4c41" roughness={0.8} flatShading />
      </mesh>
      {/* Hull keel (darker bottom) */}
      <mesh position={[0, -0.025, 0]} castShadow>
        <boxGeometry args={[0.1, 0.02, 0.25]} />
        <meshStandardMaterial color="#4e342e" roughness={0.9} flatShading />
      </mesh>
      {/* Pointed bow */}
      <mesh position={[0, 0, 0.16]} rotation={[Math.PI / 6, 0, 0]} castShadow>
        <coneGeometry args={[0.06, 0.1, 4]} />
        <meshStandardMaterial color="#6d4c41" roughness={0.8} flatShading />
      </mesh>
      {/* Mast */}
      <mesh position={[0, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.01, 0.01, 0.22, 4]} />
        <meshStandardMaterial color="#8d6e63" roughness={0.8} flatShading />
      </mesh>
      {/* Sail -- triangular plane */}
      <mesh position={[0.04, 0.1, 0.02]} rotation={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.08, 0.12, 0.005]} />
        <meshStandardMaterial color="#f5f5f5" roughness={0.7} flatShading side={2} />
      </mesh>
    </group>
  );
}

function Seagull({ position, index }: { position: [number, number, number]; index: number }) {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      const t = clock.getElapsedTime();
      const radius = 0.4;
      const speed = 0.5 + index * 0.2;
      groupRef.current.position.x = position[0] + Math.cos(t * speed + index * 2) * radius;
      groupRef.current.position.y = position[1] + Math.sin(t * 0.8 + index) * 0.05;
      groupRef.current.position.z = position[2] + Math.sin(t * speed + index * 2) * radius;
      groupRef.current.rotation.y = -(t * speed + index * 2) + Math.PI / 2;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Body */}
      <mesh>
        <sphereGeometry args={[0.012, 4, 3]} />
        <meshStandardMaterial color="#f5f5f5" roughness={0.7} flatShading />
      </mesh>
      {/* Left wing */}
      <mesh position={[-0.02, 0.003, 0]} rotation={[0, 0, 0.4]}>
        <boxGeometry args={[0.03, 0.003, 0.01]} />
        <meshStandardMaterial color="#e0e0e0" roughness={0.7} flatShading />
      </mesh>
      {/* Right wing */}
      <mesh position={[0.02, 0.003, 0]} rotation={[0, 0, -0.4]}>
        <boxGeometry args={[0.03, 0.003, 0.01]} />
        <meshStandardMaterial color="#e0e0e0" roughness={0.7} flatShading />
      </mesh>
    </group>
  );
}

export function GamePort({
  position,
  elevation: _elevation,
}: {
  position: [number, number, number];
  elevation: number;
}) {
  return (
    <group position={position}>
      {/* Dock planks -- wooden platform extending outward */}
      <mesh position={[0, 0.12, 0.15]} castShadow>
        <boxGeometry args={[0.6, 0.035, 0.7]} />
        <meshStandardMaterial color="#8d6e63" roughness={0.8} flatShading />
      </mesh>
      {/* Plank lines on dock */}
      {[-0.2, -0.05, 0.1, 0.25].map((z, i) => (
        <mesh key={`plank-${i}`} position={[0, 0.14, z]}>
          <boxGeometry args={[0.6, 0.003, 0.008]} />
          <meshStandardMaterial color="#6d4c41" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Pilings / support posts going into water */}
      {[
        [-0.25, 0.0, -0.1], [0.25, 0.0, -0.1],
        [-0.25, 0.0, 0.3], [0.25, 0.0, 0.3],
        [0, 0.0, 0.45],
      ].map(([x, y, z], i) => (
        <mesh key={`piling-${i}`} position={[x, y, z]} castShadow>
          <cylinderGeometry args={[0.025, 0.03, 0.3, 5]} />
          <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Mooring posts with rope detail */}
      {[[-0.3, 0.18, 0.45], [0.3, 0.18, 0.45]].map(([x, y, z], i) => (
        <group key={`moor-${i}`} position={[x, y, z]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.025, 0.035, 0.1, 5]} />
            <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
          </mesh>
          {/* Rope coil (torus) */}
          <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.03, 0.006, 4, 8]} />
            <meshStandardMaterial color="#a1887f" roughness={1} flatShading />
          </mesh>
        </group>
      ))}
      {/* Animated bobbing boat */}
      <BobbingBoat />
      {/* Crane */}
      <mesh position={[0.25, 0.35, -0.05]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.45, 5]} />
        <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0.1, 0.56, -0.05]} castShadow>
        <boxGeometry args={[0.3, 0.025, 0.025]} />
        <meshStandardMaterial color="#795548" roughness={0.8} flatShading />
      </mesh>
      {/* Crane support brace */}
      <mesh position={[0.18, 0.45, -0.05]} rotation={[0, 0, 0.6]} castShadow>
        <boxGeometry args={[0.015, 0.15, 0.015]} />
        <meshStandardMaterial color="#795548" roughness={0.8} flatShading />
      </mesh>
      {/* Rope from crane */}
      <mesh position={[-0.02, 0.4, -0.05]} castShadow>
        <cylinderGeometry args={[0.006, 0.006, 0.3, 4]} />
        <meshStandardMaterial color="#a1887f" roughness={1} flatShading />
      </mesh>
      {/* Hanging crate from crane */}
      <mesh position={[-0.02, 0.26, -0.05]} castShadow>
        <boxGeometry args={[0.06, 0.06, 0.06]} />
        <meshStandardMaterial color="#a1887f" roughness={0.8} flatShading />
      </mesh>
      {/* Stacked barrels */}
      {[
        [-0.2, 0.18, -0.15, 0.045],
        [-0.08, 0.18, -0.15, 0.04],
        [-0.14, 0.27, -0.15, 0.038],
      ].map(([x, y, z, r], i) => (
        <mesh key={`barrel-${i}`} position={[x, y, z]} castShadow>
          <cylinderGeometry args={[r as number, r as number, 0.1, 6]} />
          <meshStandardMaterial color={["#795548", "#6d4c41", "#8d6e63"][i]} roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Crates stacked */}
      <mesh position={[0.08, 0.17, -0.15]} castShadow>
        <boxGeometry args={[0.09, 0.09, 0.09]} />
        <meshStandardMaterial color="#a1887f" roughness={0.8} flatShading />
      </mesh>
      <mesh position={[0.08, 0.25, -0.15]} castShadow>
        <boxGeometry args={[0.07, 0.07, 0.07]} />
        <meshStandardMaterial color="#8d6e63" roughness={0.8} flatShading />
      </mesh>
      {/* Lighthouse -- tall cylinder with emissive top */}
      <mesh position={[-0.35, 0.25, -0.2]} castShadow>
        <cylinderGeometry args={[0.035, 0.055, 0.35, 6]} />
        <meshStandardMaterial color="#eceff1" roughness={0.7} flatShading />
      </mesh>
      {/* Lighthouse red band */}
      <mesh position={[-0.35, 0.25, -0.2]} castShadow>
        <cylinderGeometry args={[0.037, 0.048, 0.08, 6]} />
        <meshStandardMaterial color="#c62828" roughness={0.7} flatShading />
      </mesh>
      {/* Lighthouse platform */}
      <mesh position={[-0.35, 0.44, -0.2]} castShadow>
        <cylinderGeometry args={[0.05, 0.04, 0.04, 6]} />
        <meshStandardMaterial color="#37474f" roughness={0.8} flatShading />
      </mesh>
      {/* Lighthouse lamp */}
      <mesh position={[-0.35, 0.49, -0.2]}>
        <sphereGeometry args={[0.03, 5, 4]} />
        <meshStandardMaterial color="#ffee58" emissive="#ffee58" emissiveIntensity={0.7} flatShading />
      </mesh>
      {/* Lighthouse roof */}
      <mesh position={[-0.35, 0.53, -0.2]} castShadow>
        <coneGeometry args={[0.04, 0.05, 6]} />
        <meshStandardMaterial color="#37474f" roughness={0.9} flatShading />
      </mesh>
      {/* Seagulls circling */}
      <Seagull position={[0, 0.6, 0.2]} index={0} />
      <Seagull position={[-0.1, 0.7, 0.3]} index={1} />
      {/* Ground shadow */}
      <GroundShadow radius={0.5} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameMine  -- enhanced mine entrance with more detail
// ---------------------------------------------------------------------------
export function GameMine({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Grey stone entrance pillars */}
      <mesh position={[-0.15, 0.2, 0.2]} castShadow>
        <boxGeometry args={[0.08, 0.4, 0.12]} />
        <meshStandardMaterial color="#9e9e9e" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0.15, 0.2, 0.2]} castShadow>
        <boxGeometry args={[0.08, 0.4, 0.12]} />
        <meshStandardMaterial color="#9e9e9e" roughness={0.9} flatShading />
      </mesh>
      {/* Archway top */}
      <mesh position={[0, 0.42, 0.2]} castShadow>
        <boxGeometry args={[0.38, 0.08, 0.12]} />
        <meshStandardMaterial color="#9e9e9e" roughness={0.9} flatShading />
      </mesh>
      {/* Dark tunnel opening */}
      <mesh position={[0, 0.2, 0.2]}>
        <boxGeometry args={[0.22, 0.32, 0.05]} />
        <meshStandardMaterial color="#1a1a1a" roughness={1} flatShading />
      </mesh>
      {/* Wooden support beams -- X pattern */}
      <mesh position={[0, 0.25, 0.15]} rotation={[0, 0, Math.PI / 4]} castShadow>
        <boxGeometry args={[0.025, 0.35, 0.025]} />
        <meshStandardMaterial color="#6d4c41" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 0.25, 0.15]} rotation={[0, 0, -Math.PI / 4]} castShadow>
        <boxGeometry args={[0.025, 0.35, 0.025]} />
        <meshStandardMaterial color="#6d4c41" roughness={0.9} flatShading />
      </mesh>
      {/* Sign above entrance */}
      <mesh position={[0, 0.48, 0.22]} castShadow>
        <boxGeometry args={[0.2, 0.06, 0.02]} />
        <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
      </mesh>
      {/* Mine cart on tracks */}
      <mesh position={[0, 0.06, 0.4]} castShadow>
        <boxGeometry args={[0.12, 0.08, 0.1]} />
        <meshStandardMaterial color="#795548" roughness={0.8} flatShading />
      </mesh>
      {/* Cart ore contents */}
      <mesh position={[0, 0.11, 0.4]} castShadow>
        <sphereGeometry args={[0.04, 4, 3, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#757575" roughness={0.8} flatShading />
      </mesh>
      {/* Cart wheels */}
      {[-0.06, 0.06].map((x, i) => (
        <mesh key={`cwheel-${i}`} position={[x, 0.02, 0.4]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 0.02, 6]} />
          <meshStandardMaterial color="#616161" roughness={0.6} flatShading />
        </mesh>
      ))}
      {/* Tracks */}
      {[-0.06, 0.06].map((x, i) => (
        <mesh key={`track-${i}`} position={[x, 0.01, 0.35]} castShadow>
          <boxGeometry args={[0.018, 0.01, 0.35]} />
          <meshStandardMaterial color="#616161" roughness={0.7} flatShading />
        </mesh>
      ))}
      {/* Track crossties */}
      {[0.2, 0.28, 0.36, 0.44].map((z, i) => (
        <mesh key={`tie-${i}`} position={[0, 0.005, z]} castShadow>
          <boxGeometry args={[0.16, 0.008, 0.025]} />
          <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Pile of rocks beside entrance */}
      {[
        [-0.3, 0.04, 0.25, 0.06],
        [-0.28, 0.04, 0.18, 0.05],
        [-0.35, 0.04, 0.2, 0.04],
        [-0.3, 0.09, 0.22, 0.04],
        [-0.32, 0.04, 0.3, 0.045],
      ].map(([x, y, z, s], i) => (
        <mesh key={`rock-${i}`} position={[x, y, z]} castShadow>
          <icosahedronGeometry args={[s, 0]} />
          <meshStandardMaterial color={i % 2 === 0 ? "#8d6e63" : "#9e9e9e"} roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Lantern near entrance */}
      <mesh position={[-0.22, 0.38, 0.22]}>
        <sphereGeometry args={[0.018, 4, 4]} />
        <meshStandardMaterial color="#ffab00" emissive="#ffab00" emissiveIntensity={0.4} flatShading />
      </mesh>
      {/* Pickaxe leaning against rocks */}
      <mesh position={[-0.38, 0.12, 0.25]} rotation={[0, 0.3, 0.8]} castShadow>
        <cylinderGeometry args={[0.008, 0.008, 0.2, 4]} />
        <meshStandardMaterial color="#795548" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[-0.38, 0.2, 0.22]} castShadow>
        <boxGeometry args={[0.06, 0.015, 0.015]} />
        <meshStandardMaterial color="#616161" roughness={0.6} metalness={0.3} flatShading />
      </mesh>
      {/* Ground shadow */}
      <GroundShadow radius={0.4} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameSawmill  -- enhanced with more detail
// ---------------------------------------------------------------------------
function AnimatedSawBlade({ position }: { position: [number, number, number] }) {
  const meshRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.rotation.x = clock.getElapsedTime() * 3;
    }
  });

  return (
    <group position={position}>
      <mesh ref={meshRef} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.02, 10]} />
        <meshStandardMaterial color="#90a4ae" metalness={0.5} roughness={0.3} flatShading />
      </mesh>
      {/* Blade center darker */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.025, 6]} />
        <meshStandardMaterial color="#546e7a" metalness={0.6} roughness={0.3} flatShading />
      </mesh>
    </group>
  );
}

function AnimatedWaterWheel({ position }: { position: [number, number, number] }) {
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
        <torusGeometry args={[0.1, 0.015, 6, 8]} />
        <meshStandardMaterial color="#6d4c41" roughness={0.8} flatShading />
      </mesh>
      {/* Wheel spokes */}
      {[0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (4 * Math.PI) / 3, (5 * Math.PI) / 3].map((rot, i) => (
        <mesh key={`spoke-${i}`} rotation={[Math.PI / 2, 0, rot]} castShadow>
          <boxGeometry args={[0.005, 0.2, 0.005]} />
          <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Wheel center hub */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 0.03, 6]} />
        <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
      </mesh>
    </group>
  );
}

export function GameSawmill({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Main building */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.65, 0.5, 0.5]} />
        <meshStandardMaterial color="#a1887f" roughness={0.8} flatShading />
      </mesh>
      {/* Horizontal plank lines */}
      {[0.1, 0.2, 0.3, 0.4].map((y, i) => (
        <mesh key={`plank-${i}`} position={[0, y, 0.255]}>
          <boxGeometry args={[0.66, 0.005, 0.005]} />
          <meshStandardMaterial color="#795548" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Pitched roof */}
      <mesh position={[0, 0.58, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.48, 0.25, 4]} />
        <meshStandardMaterial color="#6d4c41" roughness={0.9} flatShading />
      </mesh>
      {/* Spinning saw blade */}
      <AnimatedSawBlade position={[0.38, 0.35, 0]} />
      {/* Log pile -- horizontal cylinders */}
      {[
        [-0.4, 0.04, -0.15], [-0.4, 0.04, -0.05], [-0.4, 0.04, 0.05],
        [-0.4, 0.12, -0.1], [-0.4, 0.12, 0.0],
        [-0.4, 0.04, 0.15],
      ].map(([x, y, z], i) => (
        <mesh key={`log-${i}`} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 0.2, 5]} />
          <meshStandardMaterial color={i % 2 === 0 ? "#6d4c41" : "#5d4037"} roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Sawdust pile */}
      <mesh position={[0.35, 0.04, 0.3]} castShadow>
        <coneGeometry args={[0.08, 0.08, 5]} />
        <meshStandardMaterial color="#d7ccc8" roughness={1} flatShading />
      </mesh>
      {/* Water wheel on the side */}
      <AnimatedWaterWheel position={[-0.35, 0.2, 0.28]} />
      {/* Water stream under wheel */}
      <mesh position={[-0.35, 0.02, 0.3]}>
        <boxGeometry args={[0.15, 0.015, 0.4]} />
        <meshStandardMaterial color="#4fc3f7" roughness={0.3} metalness={0.1} transparent opacity={0.6} flatShading />
      </mesh>
      {/* Finished lumber stacked */}
      {[
        [0.35, 0.04, -0.2, 0.12],
        [0.35, 0.04, -0.1, 0.15],
        [0.35, 0.09, -0.15, 0.12],
      ].map(([x, y, z, w], i) => (
        <mesh key={`lumber-${i}`} position={[x, y, z]} castShadow>
          <boxGeometry args={[0.04, 0.04, w as number]} />
          <meshStandardMaterial color="#d7ccc8" roughness={0.8} flatShading />
        </mesh>
      ))}
      {/* Ground shadow */}
      <GroundShadow radius={0.45} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameForge  -- enhanced with bellows, sparks, detail
// ---------------------------------------------------------------------------
function ForgeGlow({ position }: { position: [number, number, number] }) {
  const meshRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      const t = clock.getElapsedTime();
      const intensity = 0.4 + Math.sin(t * 3) * 0.15;
      (meshRef.current.material as any).emissiveIntensity = intensity;
    }
  });

  return (
    <mesh ref={meshRef} position={position}>
      <boxGeometry args={[0.18, 0.15, 0.02]} />
      <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.5} flatShading />
    </mesh>
  );
}

export function GameForge({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Stone furnace body */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial color="#44403c" roughness={0.9} flatShading />
      </mesh>
      {/* Stone detail lines */}
      {[0.1, 0.25, 0.4].map((y, i) => (
        <mesh key={`sline-${i}`} position={[0, y, 0.255]}>
          <boxGeometry args={[0.51, 0.005, 0.005]} />
          <meshStandardMaterial color="#292524" roughness={1} flatShading />
        </mesh>
      ))}
      {/* Tall chimney */}
      <mesh position={[-0.15, 0.55, -0.2]} castShadow>
        <cylinderGeometry args={[0.05, 0.07, 0.6, 6]} />
        <meshStandardMaterial color="#292524" roughness={0.9} flatShading />
      </mesh>
      {/* Chimney cap */}
      <mesh position={[-0.15, 0.86, -0.2]} castShadow>
        <cylinderGeometry args={[0.065, 0.055, 0.03, 6]} />
        <meshStandardMaterial color="#1c1917" roughness={0.9} flatShading />
      </mesh>
      {/* Smoke from chimney */}
      {[0.9, 0.97, 1.05].map((y, i) => (
        <Float key={`fsmoke-${i}`} speed={1.2} floatIntensity={0.04} rotationIntensity={0}>
          <mesh position={[-0.15, y, -0.2]}>
            <sphereGeometry args={[0.018 + i * 0.006, 4, 4]} />
            <meshStandardMaterial color="#78716c" transparent opacity={0.35 - i * 0.1} flatShading depthWrite={false} />
          </mesh>
        </Float>
      ))}
      {/* Glowing opening with pulsing intensity */}
      <ForgeGlow position={[0, 0.18, 0.255]} />
      {/* Anvil */}
      <mesh position={[0.35, 0.06, 0.15]} castShadow>
        <boxGeometry args={[0.12, 0.12, 0.1]} />
        <meshStandardMaterial color="#1c1917" roughness={0.8} flatShading />
      </mesh>
      <mesh position={[0.35, 0.14, 0.15]} castShadow>
        <boxGeometry args={[0.18, 0.04, 0.12]} />
        <meshStandardMaterial color="#292524" roughness={0.7} metalness={0.3} flatShading />
      </mesh>
      {/* Anvil horn */}
      <mesh position={[0.45, 0.14, 0.15]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <coneGeometry args={[0.02, 0.06, 4]} />
        <meshStandardMaterial color="#292524" roughness={0.7} metalness={0.3} flatShading />
      </mesh>
      {/* Bellows on the side */}
      <mesh position={[0.28, 0.2, -0.05]} castShadow>
        <boxGeometry args={[0.08, 0.06, 0.12]} />
        <meshStandardMaterial color="#795548" roughness={0.8} flatShading />
      </mesh>
      <mesh position={[0.28, 0.2, -0.12]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.06, 4]} />
        <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
      </mesh>
      {/* Water quench barrel */}
      <mesh position={[0.35, 0.05, -0.2]} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 0.1, 6]} />
        <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
      </mesh>
      {/* Water surface in barrel */}
      <mesh position={[0.35, 0.1, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.04, 6]} />
        <meshStandardMaterial color="#4fc3f7" roughness={0.3} flatShading />
      </mesh>
      {/* Tool rack on wall */}
      <mesh position={[-0.26, 0.35, 0.08]} castShadow>
        <boxGeometry args={[0.015, 0.2, 0.15]} />
        <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
      </mesh>
      {/* Hanging tools */}
      {[-0.02, 0.04, 0.1].map((z, i) => (
        <mesh key={`tool-${i}`} position={[-0.27, 0.32, z]} castShadow>
          <cylinderGeometry args={[0.006, 0.006, 0.1, 4]} />
          <meshStandardMaterial color="#616161" roughness={0.6} metalness={0.3} flatShading />
        </mesh>
      ))}
      {/* Ground shadow */}
      <GroundShadow radius={0.4} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameTreasury  -- enhanced with columns, vault door, gold piles
// ---------------------------------------------------------------------------
export function GameTreasury({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Main building */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.6, 0.5, 0.6]} />
        <meshStandardMaterial color="#a8a29e" roughness={0.7} flatShading />
      </mesh>
      {/* Decorative frieze band */}
      <mesh position={[0, 0.48, 0]} castShadow>
        <boxGeometry args={[0.62, 0.04, 0.62]} />
        <meshStandardMaterial color="#8d6e63" roughness={0.7} flatShading />
      </mesh>
      {/* Columns on front -- 3 columns */}
      {[-0.2, 0, 0.2].map((x, i) => (
        <group key={`col-${i}`} position={[x, 0, 0.31]}>
          {/* Column base */}
          <mesh position={[0, 0.02, 0]} castShadow>
            <boxGeometry args={[0.07, 0.04, 0.07]} />
            <meshStandardMaterial color="#78716c" roughness={0.6} flatShading />
          </mesh>
          {/* Column shaft */}
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.03, 0.32, 8]} />
            <meshStandardMaterial color="#a8a29e" roughness={0.6} flatShading />
          </mesh>
          {/* Column capital */}
          <mesh position={[0, 0.38, 0]} castShadow>
            <boxGeometry args={[0.06, 0.04, 0.06]} />
            <meshStandardMaterial color="#78716c" roughness={0.6} flatShading />
          </mesh>
        </group>
      ))}
      {/* Gold dome on top */}
      <mesh position={[0, 0.55, 0]} castShadow>
        <sphereGeometry args={[0.22, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#b8860b" roughness={0.35} metalness={0.2} flatShading />
      </mesh>
      {/* Dome finial */}
      <mesh position={[0, 0.68, 0]} castShadow>
        <sphereGeometry args={[0.025, 5, 4]} />
        <meshStandardMaterial color="#ffd700" roughness={0.3} metalness={0.4} flatShading />
      </mesh>
      {/* Heavy vault door */}
      <mesh position={[0, 0.2, 0.305]}>
        <boxGeometry args={[0.14, 0.3, 0.02]} />
        <meshStandardMaterial color="#44403c" roughness={1} flatShading />
      </mesh>
      {/* Door reinforcement bands */}
      {[0.12, 0.2, 0.28].map((y, i) => (
        <mesh key={`dband-${i}`} position={[0, y, 0.316]}>
          <boxGeometry args={[0.15, 0.015, 0.005]} />
          <meshStandardMaterial color="#292524" roughness={0.8} metalness={0.3} flatShading />
        </mesh>
      ))}
      {/* Door handle/lock */}
      <mesh position={[0.04, 0.2, 0.32]}>
        <sphereGeometry args={[0.012, 4, 4]} />
        <meshStandardMaterial color="#ffd700" roughness={0.3} metalness={0.5} flatShading />
      </mesh>
      {/* Gold pile clusters */}
      {[
        [0.22, 0.04, 0.35, 0.04],
        [0.28, 0.04, 0.32, 0.035],
        [0.25, 0.08, 0.34, 0.03],
        [-0.22, 0.04, 0.35, 0.035],
        [-0.25, 0.04, 0.3, 0.03],
      ].map(([x, y, z, s], i) => (
        <mesh key={`gold-${i}`} position={[x, y, z]} castShadow>
          <sphereGeometry args={[s, 5, 4]} />
          <meshStandardMaterial color="#daa520" roughness={0.3} metalness={0.4} flatShading />
        </mesh>
      ))}
      {/* Gem accent */}
      <mesh position={[0.24, 0.12, 0.34]} castShadow>
        <octahedronGeometry args={[0.02, 0]} />
        <meshStandardMaterial color="#e91e63" emissive="#e91e63" emissiveIntensity={0.3} roughness={0.2} flatShading />
      </mesh>
      {/* Ground shadow */}
      <GroundShadow radius={0.45} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameLibrary  -- enhanced with more book detail, reading light
// ---------------------------------------------------------------------------
export function GameLibrary({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Main building - warm stone */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.6, 0.5, 0.5]} />
        <meshStandardMaterial color="#c2b280" roughness={0.7} flatShading />
      </mesh>
      {/* Dome roof */}
      <mesh position={[0, 0.55, 0]} castShadow>
        <sphereGeometry args={[0.28, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#b8860b" roughness={0.4} flatShading />
      </mesh>
      {/* Arched windows on front */}
      {[-0.15, 0.15].map((x, i) => (
        <group key={`win-${i}`} position={[x, 0.3, 0.255]}>
          <mesh>
            <boxGeometry args={[0.06, 0.12, 0.01]} />
            <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.25} flatShading />
          </mesh>
          {/* Arch top */}
          <mesh position={[0, 0.06, 0]}>
            <sphereGeometry args={[0.03, 5, 4, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.25} flatShading />
          </mesh>
        </group>
      ))}
      {/* Multiple book stacks on right side */}
      {[
        [0.35, 0.06, 0.1, "#7c2d12", 0.1, 0.12],
        [0.35, 0.1, 0.1, "#1e3a5f", 0.12, 0.1],
        [0.35, 0.14, 0.1, "#365314", 0.09, 0.11],
        [0.35, 0.06, -0.05, "#4a0e4e", 0.11, 0.1],
        [0.35, 0.1, -0.05, "#8b4513", 0.1, 0.12],
      ].map(([x, y, z, c, w, d], i) => (
        <mesh key={`book-${i}`} position={[x as number, y as number, z as number]} castShadow>
          <boxGeometry args={[w as number, 0.03, d as number]} />
          <meshStandardMaterial color={c as string} roughness={0.8} flatShading />
        </mesh>
      ))}
      {/* Open book on pedestal at entrance */}
      <mesh position={[0, 0.06, 0.32]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 0.1, 6]} />
        <meshStandardMaterial color="#a8a29e" roughness={0.7} flatShading />
      </mesh>
      <mesh position={[-0.03, 0.13, 0.32]} rotation={[0, 0, -0.2]} castShadow>
        <boxGeometry args={[0.07, 0.008, 0.055]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.6} flatShading />
      </mesh>
      <mesh position={[0.03, 0.13, 0.32]} rotation={[0, 0, 0.2]} castShadow>
        <boxGeometry args={[0.07, 0.008, 0.055]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.6} flatShading />
      </mesh>
      {/* Reading candle/light */}
      <mesh position={[0, 0.16, 0.32]}>
        <sphereGeometry args={[0.012, 4, 4]} />
        <meshStandardMaterial color="#ffee58" emissive="#ffee58" emissiveIntensity={0.4} flatShading />
      </mesh>
      {/* Entrance columns */}
      {[-0.12, 0.12].map((x, i) => (
        <mesh key={`lcol-${i}`} position={[x, 0.18, 0.28]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.3, 6]} />
          <meshStandardMaterial color="#a8a29e" roughness={0.6} flatShading />
        </mesh>
      ))}
      {/* Scroll/map detail on side */}
      <mesh position={[-0.31, 0.25, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.1, 4]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.6} flatShading />
      </mesh>
      {/* Ground shadow */}
      <GroundShadow radius={0.4} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameIntelligencePost  -- dark tower with observation deck
// ---------------------------------------------------------------------------
export function GameIntelligencePost({
  position,
}: {
  position: [number, number, number];
}) {
  const windowPulseRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (windowPulseRef.current) {
      const t = clock.getElapsedTime();
      (windowPulseRef.current.material as any).emissiveIntensity = 0.2 + Math.sin(t * 2) * 0.15;
    }
  });

  return (
    <group position={position}>
      {/* Tall narrow tower */}
      <mesh position={[0, 0.4, 0]} castShadow>
        <boxGeometry args={[0.3, 0.8, 0.3]} />
        <meshStandardMaterial color="#374151" roughness={0.8} flatShading />
      </mesh>
      {/* Tower stone detail */}
      {[0.1, 0.3, 0.5, 0.7].map((y, i) => (
        <mesh key={`tstone-${i}`} position={[0, y, 0.155]}>
          <boxGeometry args={[0.31, 0.005, 0.005]} />
          <meshStandardMaterial color="#1f2937" roughness={1} flatShading />
        </mesh>
      ))}
      {/* Pointed roof */}
      <mesh position={[0, 0.9, 0]} castShadow>
        <coneGeometry args={[0.22, 0.35, 4]} />
        <meshStandardMaterial color="#1f2937" roughness={0.9} flatShading />
      </mesh>
      {/* Window slits with pulsing glow */}
      <mesh ref={windowPulseRef} position={[0, 0.55, 0.155]}>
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
      {/* Observation platform */}
      <mesh position={[0, 0.72, 0]} castShadow>
        <boxGeometry args={[0.4, 0.04, 0.4]} />
        <meshStandardMaterial color="#4b5563" roughness={0.8} flatShading />
      </mesh>
      {/* Observation platform railings */}
      {[[-0.18, 0.78, 0.18], [0.18, 0.78, 0.18], [-0.18, 0.78, -0.18], [0.18, 0.78, -0.18]].map(([x, y, z], i) => (
        <mesh key={`orail-${i}`} position={[x, y, z]} castShadow>
          <boxGeometry args={[0.015, 0.08, 0.015]} />
          <meshStandardMaterial color="#4b5563" roughness={0.8} flatShading />
        </mesh>
      ))}
      {/* Spy glass / telescope detail on platform */}
      <mesh position={[0.15, 0.78, 0.08]} rotation={[0.3, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.008, 0.015, 0.08, 4]} />
        <meshStandardMaterial color="#78716c" roughness={0.5} metalness={0.3} flatShading />
      </mesh>
      {/* Ground shadow */}
      <GroundShadow radius={0.35} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameWorkshop  -- open-air workshop with more tools
// ---------------------------------------------------------------------------
export function GameWorkshop({
  position,
}: {
  position: [number, number, number];
}) {
  const gearRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (gearRef.current) {
      gearRef.current.rotation.z = clock.getElapsedTime() * 0.5;
    }
  });

  return (
    <group position={position}>
      {/* 4 poles at corners */}
      {[[-0.3, 0.2, -0.25], [-0.3, 0.2, 0.25], [0.3, 0.2, -0.25], [0.3, 0.2, 0.25]].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <cylinderGeometry args={[0.02, 0.025, 0.4, 5]} />
          <meshStandardMaterial color="#92400e" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Cross braces */}
      <mesh position={[0, 0.3, 0.25]} rotation={[0, 0, Math.PI / 6]} castShadow>
        <boxGeometry args={[0.012, 0.25, 0.012]} />
        <meshStandardMaterial color="#92400e" roughness={0.9} flatShading />
      </mesh>
      {/* Flat roof */}
      <mesh position={[0, 0.42, 0]} castShadow>
        <boxGeometry args={[0.7, 0.03, 0.6]} />
        <meshStandardMaterial color="#92400e" roughness={0.8} flatShading />
      </mesh>
      {/* Workbench */}
      <mesh position={[0, 0.14, 0]} castShadow>
        <boxGeometry args={[0.55, 0.06, 0.3]} />
        <meshStandardMaterial color="#d6d3d1" roughness={0.7} flatShading />
      </mesh>
      {/* Table legs */}
      {[[-0.22, 0.05, -0.1], [-0.22, 0.05, 0.1], [0.22, 0.05, -0.1], [0.22, 0.05, 0.1]].map(([x, y, z], i) => (
        <mesh key={`leg-${i}`} position={[x, y, z]} castShadow>
          <boxGeometry args={[0.025, 0.1, 0.025]} />
          <meshStandardMaterial color="#92400e" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Tool shapes on table */}
      <mesh position={[-0.1, 0.2, 0]} castShadow>
        <boxGeometry args={[0.04, 0.06, 0.04]} />
        <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
      </mesh>
      <mesh position={[0.1, 0.2, 0.05]} rotation={[0, 0, Math.PI / 4]} castShadow>
        <cylinderGeometry args={[0.008, 0.008, 0.12, 4]} />
        <meshStandardMaterial color="#78716c" roughness={0.5} flatShading />
      </mesh>
      <mesh position={[0, 0.19, -0.05]} castShadow>
        <boxGeometry args={[0.08, 0.02, 0.02]} />
        <meshStandardMaterial color="#616161" roughness={0.5} metalness={0.3} flatShading />
      </mesh>
      {/* Animated gear on side */}
      <mesh ref={gearRef} position={[0.36, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.06, 0.012, 6, 8]} />
        <meshStandardMaterial color="#78716c" roughness={0.5} metalness={0.3} flatShading />
      </mesh>
      {/* Gear hub */}
      <mesh position={[0.36, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.015, 6]} />
        <meshStandardMaterial color="#57534e" roughness={0.5} metalness={0.3} flatShading />
      </mesh>
      {/* Blueprints/plans hanging */}
      <mesh position={[-0.3, 0.3, 0]} castShadow>
        <boxGeometry args={[0.005, 0.12, 0.1]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.7} flatShading side={2} />
      </mesh>
      {/* Ground shadow */}
      <GroundShadow radius={0.45} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Remaining structure models (masonry, wall, armory, siege_workshop)
// These get more modest upgrades -- mainly adding ground shadows and detail lines
// ---------------------------------------------------------------------------

export function GameMasonry({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.6, 0.5, 0.6]} />
        <meshStandardMaterial color="#d6d3d1" roughness={0.7} flatShading />
      </mesh>
      {/* Stone block detail */}
      {[0.1, 0.25, 0.4].map((y, i) => (
        <mesh key={`mline-${i}`} position={[0, y, 0.305]}>
          <boxGeometry args={[0.61, 0.005, 0.005]} />
          <meshStandardMaterial color="#a8a29e" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Chimney */}
      <mesh position={[0.2, 0.6, 0.2]} castShadow>
        <boxGeometry args={[0.12, 0.3, 0.12]} />
        <meshStandardMaterial color="#78716c" roughness={0.8} flatShading />
      </mesh>
      {/* Stone pile beside */}
      {[
        [-0.35, 0.05, 0.2, 0.05],
        [-0.3, 0.05, 0.28, 0.04],
        [-0.33, 0.1, 0.24, 0.035],
      ].map(([x, y, z, s], i) => (
        <mesh key={`sp-${i}`} position={[x, y, z]} castShadow>
          <icosahedronGeometry args={[s, 0]} />
          <meshStandardMaterial color="#bdbdbd" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Window */}
      <mesh position={[0, 0.35, 0.305]}>
        <boxGeometry args={[0.06, 0.06, 0.01]} />
        <meshStandardMaterial color="#ffee58" emissive="#ffee58" emissiveIntensity={0.25} flatShading />
      </mesh>
      <GroundShadow radius={0.45} />
    </group>
  );
}

export function GameWall({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Base wall */}
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[0.9, 0.4, 0.25]} />
        <meshStandardMaterial color="#616161" roughness={0.95} flatShading />
      </mesh>
      {/* Upper wall */}
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[0.9, 0.15, 0.25]} />
        <meshStandardMaterial color="#78909c" roughness={0.9} flatShading />
      </mesh>
      {/* Mortar lines */}
      {[0.08, 0.18, 0.28, 0.38].map((y, i) => (
        <mesh key={`wmortar-${i}`} position={[0, y, 0.128]}>
          <boxGeometry args={[0.91, 0.004, 0.004]} />
          <meshStandardMaterial color="#424242" roughness={1} flatShading />
        </mesh>
      ))}
      {/* Battlements */}
      {[-0.35, -0.15, 0.05, 0.25].map((x, i) => (
        <mesh key={`cren-${i}`} position={[x, 0.58, 0]} castShadow>
          <boxGeometry args={[0.12, i % 2 === 0 ? 0.12 : 0.06, 0.26]} />
          <meshStandardMaterial color="#90a4ae" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Arrow slits */}
      {[0, -0.25].map((x, i) => (
        <mesh key={`wslit-${i}`} position={[x, 0.3, 0.13]}>
          <boxGeometry args={[0.03, 0.12, 0.01]} />
          <meshStandardMaterial color="#1a1a1a" roughness={1} flatShading />
        </mesh>
      ))}
      {/* Torch on wall */}
      <mesh position={[0.3, 0.4, 0.13]}>
        <sphereGeometry args={[0.018, 4, 4]} />
        <meshStandardMaterial color="#ff8f00" emissive="#ff8f00" emissiveIntensity={0.4} flatShading />
      </mesh>
      <GroundShadow radius={0.5} opacity={0.1} />
    </group>
  );
}

export function GameArmory({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Reinforced building */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.6, 0.5, 0.5]} />
        <meshStandardMaterial color="#374151" roughness={0.8} flatShading />
      </mesh>
      {/* Iron reinforcement bands */}
      {[0.1, 0.25, 0.4].map((y, i) => (
        <mesh key={`aband-${i}`} position={[0, y, 0.255]}>
          <boxGeometry args={[0.62, 0.015, 0.008]} />
          <meshStandardMaterial color="#1c1917" roughness={0.8} metalness={0.3} flatShading />
        </mesh>
      ))}
      {/* Flat reinforced roof */}
      <mesh position={[0, 0.52, 0]} castShadow>
        <boxGeometry args={[0.65, 0.04, 0.55]} />
        <meshStandardMaterial color="#1f2937" roughness={0.9} flatShading />
      </mesh>
      {/* Metal door */}
      <mesh position={[0, 0.18, 0.255]}>
        <boxGeometry args={[0.16, 0.28, 0.02]} />
        <meshStandardMaterial color="#1c1917" roughness={1} flatShading />
      </mesh>
      {/* Door rivets */}
      {[
        [-0.05, 0.25], [-0.05, 0.12], [0.05, 0.25], [0.05, 0.12],
      ].map(([x, y], i) => (
        <mesh key={`rivet-${i}`} position={[x, y, 0.27]}>
          <sphereGeometry args={[0.008, 4, 4]} />
          <meshStandardMaterial color="#4b5563" roughness={0.6} metalness={0.4} flatShading />
        </mesh>
      ))}
      {/* Weapon racks -- crossed cylinders */}
      {[0, 0.1, -0.1].map((z, i) => (
        <group key={`wrack-${i}`}>
          <mesh position={[0.305, 0.3, z]} rotation={[0, 0, Math.PI / 5]} castShadow>
            <cylinderGeometry args={[0.01, 0.01, 0.3, 4]} />
            <meshStandardMaterial color="#78716c" roughness={0.5} metalness={0.3} flatShading />
          </mesh>
          {i < 2 && (
            <mesh position={[0.305, 0.3, z]} rotation={[0, 0, -Math.PI / 5]} castShadow>
              <cylinderGeometry args={[0.01, 0.01, 0.3, 4]} />
              <meshStandardMaterial color="#78716c" roughness={0.5} metalness={0.3} flatShading />
            </mesh>
          )}
        </group>
      ))}
      {/* Shield on front */}
      <mesh position={[-0.15, 0.35, 0.26]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.065, 0.065, 0.018, 8]} />
        <meshStandardMaterial color="#b91c1c" roughness={0.6} flatShading />
      </mesh>
      {/* Shield boss */}
      <mesh position={[-0.15, 0.35, 0.27]}>
        <sphereGeometry args={[0.02, 5, 4, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#ffd54f" roughness={0.4} metalness={0.3} flatShading />
      </mesh>
      <GroundShadow radius={0.45} />
    </group>
  );
}

export function GameSiegeWorkshop({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Large dark wood building */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.8, 0.5, 0.7]} />
        <meshStandardMaterial color="#5c3a1e" roughness={0.8} flatShading />
      </mesh>
      {/* Plank details */}
      {[0.08, 0.2, 0.32, 0.44].map((y, i) => (
        <mesh key={`swplank-${i}`} position={[0, y, 0.355]}>
          <boxGeometry args={[0.81, 0.005, 0.005]} />
          <meshStandardMaterial color="#3b1f0e" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Flat roof */}
      <mesh position={[0, 0.52, 0]} castShadow>
        <boxGeometry args={[0.85, 0.04, 0.75]} />
        <meshStandardMaterial color="#3b1f0e" roughness={0.9} flatShading />
      </mesh>
      {/* Open front recess */}
      <mesh position={[0, 0.2, 0.34]}>
        <boxGeometry args={[0.4, 0.35, 0.05]} />
        <meshStandardMaterial color="#1c1917" roughness={1} flatShading />
      </mesh>
      {/* Catapult arm */}
      <mesh position={[0, 0.32, 0.28]} rotation={[0, 0, -Math.PI / 5]} castShadow>
        <boxGeometry args={[0.035, 0.35, 0.035]} />
        <meshStandardMaterial color="#92400e" roughness={0.8} flatShading />
      </mesh>
      {/* Catapult base */}
      <mesh position={[0, 0.1, 0.28]} castShadow>
        <boxGeometry args={[0.18, 0.08, 0.15]} />
        <meshStandardMaterial color="#78716c" roughness={0.7} flatShading />
      </mesh>
      {/* Catapult boulder */}
      <mesh position={[0.1, 0.48, 0.28]} castShadow>
        <icosahedronGeometry args={[0.03, 0]} />
        <meshStandardMaterial color="#9e9e9e" roughness={0.9} flatShading />
      </mesh>
      {/* Wheels */}
      {[-0.42, 0.42].map((x, i) => (
        <group key={`sw-wheel-${i}`}>
          <mesh position={[x, 0.1, -0.15]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.08, 0.08, 0.03, 8]} />
            <meshStandardMaterial color="#57534e" roughness={0.7} flatShading />
          </mesh>
          <mesh position={[x, 0.1, 0.15]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.08, 0.08, 0.03, 8]} />
            <meshStandardMaterial color="#57534e" roughness={0.7} flatShading />
          </mesh>
        </group>
      ))}
      {/* Rope detail */}
      <mesh position={[0.2, 0.35, 0.2]} rotation={[0.3, 0, 0.5]} castShadow>
        <cylinderGeometry args={[0.008, 0.008, 0.25, 4]} />
        <meshStandardMaterial color="#92400e" roughness={1} flatShading />
      </mesh>
      {/* Ammo pile -- rocks */}
      {[
        [-0.3, 0.04, 0.2, 0.035],
        [-0.25, 0.04, 0.25, 0.03],
        [-0.28, 0.08, 0.22, 0.025],
      ].map(([x, y, z, s], i) => (
        <mesh key={`ammo-${i}`} position={[x, y, z]} castShadow>
          <icosahedronGeometry args={[s, 0]} />
          <meshStandardMaterial color="#757575" roughness={0.9} flatShading />
        </mesh>
      ))}
      <GroundShadow radius={0.55} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameApartment — Modern residential building (3 stories)
// ---------------------------------------------------------------------------
export function GameApartment({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Main building body — 3 stories */}
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[0.7, 0.9, 0.6]} />
        <meshStandardMaterial color="#e0e0e0" roughness={0.6} flatShading />
      </mesh>
      {/* Floor separators — dark lines */}
      {[0.3, 0.6, 0.9].map((y, i) => (
        <mesh key={`floor-sep-${i}`} position={[0, y, 0.305]}>
          <boxGeometry args={[0.72, 0.015, 0.005]} />
          <meshStandardMaterial color="#424242" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Windows — 3 per floor, emissive yellow */}
      {[0.18, 0.48, 0.78].map((y, fi) =>
        [-0.2, 0, 0.2].map((x, wi) => (
          <mesh key={`win-${fi}-${wi}`} position={[x, y, 0.306]}>
            <boxGeometry args={[0.1, 0.08, 0.005]} />
            <meshStandardMaterial color="#ffee58" emissive="#ffee58" emissiveIntensity={0.4} flatShading />
          </mesh>
        ))
      )}
      {/* Flat roof */}
      <mesh position={[0, 0.91, 0]} castShadow>
        <boxGeometry args={[0.74, 0.02, 0.64]} />
        <meshStandardMaterial color="#bdbdbd" roughness={0.7} flatShading />
      </mesh>
      {/* AC unit on roof */}
      <mesh position={[0.2, 0.96, -0.1]} castShadow>
        <boxGeometry args={[0.12, 0.08, 0.1]} />
        <meshStandardMaterial color="#9e9e9e" roughness={0.7} flatShading />
      </mesh>
      {/* Balconies — protruding thin boxes */}
      {[0.48, 0.78].map((y, i) => (
        <group key={`balcony-${i}`}>
          {/* Balcony floor */}
          <mesh position={[-0.2, y - 0.06, 0.38]} castShadow>
            <boxGeometry args={[0.15, 0.015, 0.1]} />
            <meshStandardMaterial color="#bdbdbd" roughness={0.7} flatShading />
          </mesh>
          {/* Balcony railing */}
          <mesh position={[-0.2, y, 0.43]}>
            <cylinderGeometry args={[0.003, 0.003, 0.1, 4]} />
            <meshStandardMaterial color="#757575" roughness={0.5} metalness={0.3} flatShading />
          </mesh>
          {/* Railing top bar */}
          <mesh position={[-0.2, y + 0.05, 0.38]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.003, 0.003, 0.1, 4]} />
            <meshStandardMaterial color="#757575" roughness={0.5} metalness={0.3} flatShading />
          </mesh>
        </group>
      ))}
      {/* Glass entrance door */}
      <mesh position={[0, 0.08, 0.306]}>
        <boxGeometry args={[0.12, 0.16, 0.005]} />
        <meshStandardMaterial color="#4dd0e1" emissive="#4dd0e1" emissiveIntensity={0.2} flatShading />
      </mesh>
      {/* Planter boxes at base */}
      {[-0.25, 0.25].map((x, i) => (
        <mesh key={`planter-${i}`} position={[x, 0.03, 0.35]} castShadow>
          <boxGeometry args={[0.1, 0.05, 0.06]} />
          <meshStandardMaterial color="#43a047" roughness={0.8} flatShading />
        </mesh>
      ))}
      <GroundShadow radius={0.5} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameFactory — Industrial building
// ---------------------------------------------------------------------------
export function GameFactory({
  position,
}: {
  position: [number, number, number];
}) {
  const ventRef = useRef<Mesh>(null);
  useFrame((_, delta) => {
    if (ventRef.current) ventRef.current.rotation.y += delta * 2;
  });

  return (
    <group position={position}>
      {/* Main building */}
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.9, 0.6, 0.7]} />
        <meshStandardMaterial color="#424242" roughness={0.7} flatShading />
      </mesh>
      {/* Smokestacks */}
      {[-0.2, 0.2].map((x, i) => (
        <group key={`stack-${i}`}>
          <mesh position={[x, 0.8, -0.15]} castShadow>
            <cylinderGeometry args={[0.04, 0.06, 0.5, 8]} />
            <meshStandardMaterial color="#616161" roughness={0.7} flatShading />
          </mesh>
          {/* Smoke puffs */}
          {[1.1, 1.2, 1.32].map((y, j) => (
            <Float key={`smoke-${i}-${j}`} speed={1.2} floatIntensity={0.04} rotationIntensity={0}>
              <mesh position={[x + j * 0.01, y, -0.15]}>
                <sphereGeometry args={[0.025 + j * 0.01, 5, 4]} />
                <meshStandardMaterial color="#bdbdbd" transparent opacity={0.4 - j * 0.1} flatShading depthWrite={false} />
              </mesh>
            </Float>
          ))}
        </group>
      ))}
      {/* Loading dock — platform */}
      <mesh position={[0, 0.06, 0.42]} castShadow>
        <boxGeometry args={[0.4, 0.06, 0.15]} />
        <meshStandardMaterial color="#757575" roughness={0.8} flatShading />
      </mesh>
      {/* Small truck on dock */}
      <mesh position={[0, 0.14, 0.42]} castShadow>
        <boxGeometry args={[0.15, 0.08, 0.1]} />
        <meshStandardMaterial color="#e0e0e0" roughness={0.6} flatShading />
      </mesh>
      {/* Truck wheels */}
      {[-0.06, 0.06].map((x, i) => (
        <mesh key={`tw-${i}`} position={[x, 0.09, 0.48]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.02, 6]} />
          <meshStandardMaterial color="#212121" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Large sliding door */}
      <mesh position={[0, 0.22, 0.355]}>
        <boxGeometry args={[0.3, 0.35, 0.01]} />
        <meshStandardMaterial color="#757575" roughness={0.6} flatShading />
      </mesh>
      {/* Ventilation unit on roof — spinning */}
      <mesh ref={ventRef} position={[-0.25, 0.65, 0.15]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 0.06, 8]} />
        <meshStandardMaterial color="#9e9e9e" roughness={0.5} metalness={0.2} flatShading />
      </mesh>
      {/* Warning stripes near door */}
      {[0.08, 0.04, 0.0, -0.04, -0.08].map((y, i) => (
        <mesh key={`stripe-${i}`} position={[i % 2 === 0 ? -0.18 : -0.17, y + 0.06, 0.356]}>
          <boxGeometry args={[0.04, 0.015, 0.005]} />
          <meshStandardMaterial color={i % 2 === 0 ? "#ffeb3b" : "#212121"} roughness={0.8} flatShading />
        </mesh>
      ))}
      {/* Conveyor belt — angled boxes from building to ground */}
      <mesh position={[0.35, 0.2, 0.3]} rotation={[0, 0, -Math.PI / 6]} castShadow>
        <boxGeometry args={[0.04, 0.35, 0.08]} />
        <meshStandardMaterial color="#616161" roughness={0.6} flatShading />
      </mesh>
      <GroundShadow radius={0.6} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameBank — Financial institution (classical-modern hybrid)
// ---------------------------------------------------------------------------
export function GameBank({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Steps — 3 ascending */}
      {[0.015, 0.04, 0.065].map((y, i) => (
        <mesh key={`step-${i}`} position={[0, y, 0.32 + i * 0.04]} castShadow>
          <boxGeometry args={[0.7 - i * 0.05, 0.025, 0.08]} />
          <meshStandardMaterial color="#e0e0e0" roughness={0.6} flatShading />
        </mesh>
      ))}
      {/* Main building body */}
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.8, 0.55, 0.7]} />
        <meshStandardMaterial color="#f5f5f5" roughness={0.5} flatShading />
      </mesh>
      {/* 4 front columns */}
      {[-0.28, -0.1, 0.1, 0.28].map((x, i) => (
        <group key={`col-${i}`}>
          <mesh position={[x, 0.35, 0.38]} castShadow>
            <cylinderGeometry args={[0.03, 0.035, 0.55, 8]} />
            <meshStandardMaterial color="#eeeeee" roughness={0.4} flatShading />
          </mesh>
          {/* Column capital */}
          <mesh position={[x, 0.63, 0.38]} castShadow>
            <boxGeometry args={[0.08, 0.03, 0.08]} />
            <meshStandardMaterial color="#e0e0e0" roughness={0.4} flatShading />
          </mesh>
        </group>
      ))}
      {/* Gold-tinted glass facade */}
      <mesh position={[0, 0.38, 0.356]}>
        <boxGeometry args={[0.4, 0.3, 0.005]} />
        <meshStandardMaterial color="#ffd54f" emissive="#ffd54f" emissiveIntensity={0.15} transparent opacity={0.7} flatShading />
      </mesh>
      {/* Ornate door */}
      <mesh position={[0, 0.15, 0.356]}>
        <boxGeometry args={[0.12, 0.2, 0.01]} />
        <meshStandardMaterial color="#5d4037" roughness={0.8} flatShading />
      </mesh>
      {/* Vault door on side — circle with cross */}
      <mesh position={[0.406, 0.3, 0]} rotation={[0, Math.PI / 2, 0]}>
        <circleGeometry args={[0.1, 16]} />
        <meshStandardMaterial color="#9e9e9e" roughness={0.4} metalness={0.5} flatShading />
      </mesh>
      {/* Vault cross */}
      <mesh position={[0.41, 0.3, 0]}>
        <boxGeometry args={[0.005, 0.15, 0.02]} />
        <meshStandardMaterial color="#616161" roughness={0.5} metalness={0.3} flatShading />
      </mesh>
      <mesh position={[0.41, 0.3, 0]}>
        <boxGeometry args={[0.005, 0.02, 0.15]} />
        <meshStandardMaterial color="#616161" roughness={0.5} metalness={0.3} flatShading />
      </mesh>
      {/* Roof pediment */}
      <mesh position={[0, 0.64, 0]} castShadow>
        <boxGeometry args={[0.85, 0.03, 0.75]} />
        <meshStandardMaterial color="#e0e0e0" roughness={0.5} flatShading />
      </mesh>
      {/* Clock tower element */}
      <mesh position={[0, 0.78, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 0.25, 8]} />
        <meshStandardMaterial color="#f5f5f5" roughness={0.5} flatShading />
      </mesh>
      {/* Clock face */}
      <mesh position={[0, 0.82, 0.045]} rotation={[0, 0, 0]}>
        <circleGeometry args={[0.035, 12]} />
        <meshStandardMaterial color="#ffffff" roughness={0.3} flatShading />
      </mesh>
      {/* Clock hands */}
      <mesh position={[0, 0.835, 0.048]}>
        <boxGeometry args={[0.003, 0.025, 0.003]} />
        <meshStandardMaterial color="#212121" flatShading />
      </mesh>
      <mesh position={[0.008, 0.82, 0.048]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.003, 0.018, 0.003]} />
        <meshStandardMaterial color="#212121" flatShading />
      </mesh>
      {/* Gold sphere on top */}
      <mesh position={[0, 0.93, 0]} castShadow>
        <sphereGeometry args={[0.03, 8, 6]} />
        <meshStandardMaterial color="#ffd54f" roughness={0.3} metalness={0.5} flatShading />
      </mesh>
      <GroundShadow radius={0.55} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameHospital — Medical facility
// ---------------------------------------------------------------------------
export function GameHospital({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Main building */}
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.8, 0.55, 0.6]} />
        <meshStandardMaterial color="#ffffff" roughness={0.5} flatShading />
      </mesh>
      {/* Red cross — horizontal */}
      <mesh position={[0, 0.38, 0.305]}>
        <boxGeometry args={[0.18, 0.05, 0.005]} />
        <meshStandardMaterial color="#d32f2f" roughness={0.7} flatShading />
      </mesh>
      {/* Red cross — vertical */}
      <mesh position={[0, 0.38, 0.305]}>
        <boxGeometry args={[0.05, 0.18, 0.005]} />
        <meshStandardMaterial color="#d32f2f" roughness={0.7} flatShading />
      </mesh>
      {/* Windows — 2 rows of 3 */}
      {[0.2, 0.42].map((y, ri) =>
        [-0.25, -0.05, 0.15].map((x, wi) => (
          <mesh key={`hwin-${ri}-${wi}`} position={[x, y, 0.306]}>
            <boxGeometry args={[0.08, 0.06, 0.005]} />
            <meshStandardMaterial color="#e3f2fd" emissive="#e3f2fd" emissiveIntensity={0.3} flatShading />
          </mesh>
        ))
      )}
      {/* Flat roof */}
      <mesh position={[0, 0.58, 0]} castShadow>
        <boxGeometry args={[0.84, 0.02, 0.64]} />
        <meshStandardMaterial color="#e0e0e0" roughness={0.6} flatShading />
      </mesh>
      {/* Helicopter pad on roof — circle */}
      <mesh position={[0.15, 0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.12, 12]} />
        <meshStandardMaterial color="#ffeb3b" roughness={0.7} flatShading />
      </mesh>
      {/* H mark on helipad */}
      <mesh position={[0.15, 0.605, 0]}>
        <boxGeometry args={[0.06, 0.005, 0.01]} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </mesh>
      <mesh position={[0.12, 0.605, 0]}>
        <boxGeometry args={[0.01, 0.005, 0.06]} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </mesh>
      <mesh position={[0.18, 0.605, 0]}>
        <boxGeometry args={[0.01, 0.005, 0.06]} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </mesh>
      {/* Ambulance at entrance */}
      <mesh position={[-0.2, 0.06, 0.4]} castShadow>
        <boxGeometry args={[0.18, 0.1, 0.08]} />
        <meshStandardMaterial color="#ffffff" roughness={0.5} flatShading />
      </mesh>
      {/* Ambulance red stripe */}
      <mesh position={[-0.2, 0.06, 0.445]}>
        <boxGeometry args={[0.15, 0.02, 0.005]} />
        <meshStandardMaterial color="#d32f2f" roughness={0.7} flatShading />
      </mesh>
      {/* Ambulance blue light */}
      <mesh position={[-0.2, 0.13, 0.4]}>
        <boxGeometry args={[0.04, 0.025, 0.03]} />
        <meshStandardMaterial color="#2196f3" emissive="#2196f3" emissiveIntensity={0.6} flatShading />
      </mesh>
      {/* Ambulance wheels */}
      {[-0.27, -0.13].map((x, i) => (
        <mesh key={`amb-w-${i}`} position={[x, 0.02, 0.44]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 0.015, 6]} />
          <meshStandardMaterial color="#212121" roughness={0.9} flatShading />
        </mesh>
      ))}
      {/* Entrance canopy */}
      <mesh position={[0.1, 0.52, 0.38]} castShadow>
        <boxGeometry args={[0.3, 0.015, 0.15]} />
        <meshStandardMaterial color="#e0e0e0" roughness={0.6} flatShading />
      </mesh>
      {/* Garden area beside building */}
      <mesh position={[0.5, 0.02, 0]} castShadow>
        <boxGeometry args={[0.15, 0.03, 0.4]} />
        <meshStandardMaterial color="#43a047" roughness={0.8} flatShading />
      </mesh>
      <GroundShadow radius={0.55} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameSchool — Educational building
// ---------------------------------------------------------------------------
export function GameSchool({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Main building — warm brick */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.9, 0.45, 0.6]} />
        <meshStandardMaterial color="#8d6e63" roughness={0.8} flatShading />
      </mesh>
      {/* Bell tower — taller center section */}
      <mesh position={[0, 0.6, 0]} castShadow>
        <boxGeometry args={[0.2, 0.35, 0.2]} />
        <meshStandardMaterial color="#795548" roughness={0.8} flatShading />
      </mesh>
      {/* Tower roof */}
      <mesh position={[0, 0.82, 0]} castShadow>
        <boxGeometry args={[0.24, 0.03, 0.24]} />
        <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
      </mesh>
      {/* Bell */}
      <mesh position={[0, 0.73, 0.105]}>
        <sphereGeometry args={[0.025, 6, 5]} />
        <meshStandardMaterial color="#ffd54f" roughness={0.3} metalness={0.5} flatShading />
      </mesh>
      {/* Clock face on tower */}
      <mesh position={[0, 0.6, 0.105]}>
        <circleGeometry args={[0.04, 10]} />
        <meshStandardMaterial color="#ffffff" roughness={0.3} flatShading />
      </mesh>
      {/* Clock lines */}
      <mesh position={[0, 0.62, 0.108]}>
        <boxGeometry args={[0.003, 0.025, 0.003]} />
        <meshStandardMaterial color="#212121" flatShading />
      </mesh>
      <mesh position={[0.015, 0.6, 0.108]} rotation={[0, 0, Math.PI / 3]}>
        <boxGeometry args={[0.003, 0.02, 0.003]} />
        <meshStandardMaterial color="#212121" flatShading />
      </mesh>
      {/* Classroom windows — 2 rows of 4 */}
      {[0.15, 0.35].map((y, ri) =>
        [-0.32, -0.15, 0.15, 0.32].map((x, wi) => (
          <mesh key={`swin-${ri}-${wi}`} position={[x, y, 0.305]}>
            <boxGeometry args={[0.08, 0.07, 0.005]} />
            <meshStandardMaterial color="#ffee58" emissive="#ffee58" emissiveIntensity={0.3} flatShading />
          </mesh>
        ))
      )}
      {/* Main roof */}
      <mesh position={[0, 0.49, 0]} castShadow>
        <boxGeometry args={[0.94, 0.025, 0.64]} />
        <meshStandardMaterial color="#5d4037" roughness={0.9} flatShading />
      </mesh>
      {/* Flagpole */}
      <mesh position={[0.38, 0.55, 0.25]} castShadow>
        <cylinderGeometry args={[0.008, 0.008, 0.6, 4]} />
        <meshStandardMaterial color="#9e9e9e" roughness={0.4} metalness={0.3} flatShading />
      </mesh>
      {/* Flag */}
      <mesh position={[0.42, 0.8, 0.25]}>
        <boxGeometry args={[0.08, 0.05, 0.005]} />
        <meshStandardMaterial color="#d32f2f" roughness={0.7} flatShading />
      </mesh>
      {/* Playground — swing set */}
      {[-0.35, -0.25].map((x, i) => (
        <mesh key={`swing-pole-${i}`} position={[x, 0.15, -0.42]} castShadow>
          <cylinderGeometry args={[0.008, 0.008, 0.25, 4]} />
          <meshStandardMaterial color="#f57c00" roughness={0.6} flatShading />
        </mesh>
      ))}
      {/* Swing crossbar */}
      <mesh position={[-0.3, 0.27, -0.42]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.006, 0.006, 0.12, 4]} />
        <meshStandardMaterial color="#f57c00" roughness={0.6} flatShading />
      </mesh>
      {/* Slide */}
      <mesh position={[-0.1, 0.1, -0.42]} rotation={[0, 0, -Math.PI / 5]} castShadow>
        <boxGeometry args={[0.04, 0.2, 0.06]} />
        <meshStandardMaterial color="#4caf50" roughness={0.6} flatShading />
      </mesh>
      {/* Books near door */}
      {[
        { x: 0.2, color: "#d32f2f" },
        { x: 0.23, color: "#1565c0" },
        { x: 0.215, color: "#43a047" },
      ].map((b, i) => (
        <mesh key={`book-${i}`} position={[b.x, 0.04 + i * 0.02, 0.35]} castShadow>
          <boxGeometry args={[0.04, 0.015, 0.03]} />
          <meshStandardMaterial color={b.color} roughness={0.7} flatShading />
        </mesh>
      ))}
      <GroundShadow radius={0.55} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GamePowerPlant — Energy facility with cooling towers
// ---------------------------------------------------------------------------
export function GamePowerPlant({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Main facility building */}
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[0.6, 0.35, 0.5]} />
        <meshStandardMaterial color="#616161" roughness={0.7} flatShading />
      </mesh>
      {/* Cooling towers — 2 hyperboloid shapes (approximated with tapered cylinders) */}
      {[-0.25, 0.25].map((x, i) => (
        <group key={`tower-${i}`}>
          {/* Lower wider section */}
          <mesh position={[x, 0.2, -0.15]} castShadow>
            <cylinderGeometry args={[0.08, 0.14, 0.35, 10]} />
            <meshStandardMaterial color="#9e9e9e" roughness={0.6} flatShading />
          </mesh>
          {/* Upper wider section */}
          <mesh position={[x, 0.55, -0.15]} castShadow>
            <cylinderGeometry args={[0.12, 0.08, 0.35, 10]} />
            <meshStandardMaterial color="#9e9e9e" roughness={0.6} flatShading />
          </mesh>
          {/* Steam rising */}
          {[0.78, 0.88, 1.0].map((y, j) => (
            <Float key={`steam-${i}-${j}`} speed={1.5} floatIntensity={0.05} rotationIntensity={0}>
              <mesh position={[x + j * 0.01, y, -0.15]}>
                <sphereGeometry args={[0.03 + j * 0.015, 5, 4]} />
                <meshStandardMaterial color="#ffffff" transparent opacity={0.35 - j * 0.1} flatShading depthWrite={false} />
              </mesh>
            </Float>
          ))}
        </group>
      ))}
      {/* Power line extending outward */}
      <mesh position={[0.45, 0.5, 0.2]} castShadow>
        <cylinderGeometry args={[0.008, 0.008, 0.6, 4]} />
        <meshStandardMaterial color="#616161" roughness={0.5} metalness={0.3} flatShading />
      </mesh>
      {/* Wire on power line */}
      <mesh position={[0.45, 0.45, 0.35]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.003, 0.003, 0.2, 4]} />
        <meshStandardMaterial color="#212121" roughness={0.7} flatShading />
      </mesh>
      {/* Warning signs — yellow triangles (approximated as boxes) */}
      <mesh position={[0.32, 0.15, 0.26]}>
        <boxGeometry args={[0.06, 0.06, 0.005]} />
        <meshStandardMaterial color="#ffeb3b" roughness={0.7} flatShading />
      </mesh>
      {/* Fence compound border */}
      {[
        { pos: [0.5, 0.08, 0] as [number, number, number], size: [0.01, 0.15, 0.7] as [number, number, number] },
        { pos: [-0.5, 0.08, 0] as [number, number, number], size: [0.01, 0.15, 0.7] as [number, number, number] },
        { pos: [0, 0.08, 0.35] as [number, number, number], size: [1.0, 0.15, 0.01] as [number, number, number] },
        { pos: [0, 0.08, -0.35] as [number, number, number], size: [1.0, 0.15, 0.01] as [number, number, number] },
      ].map((f, i) => (
        <mesh key={`fence-${i}`} position={f.pos}>
          <boxGeometry args={f.size} />
          <meshStandardMaterial color="#78909c" transparent opacity={0.5} roughness={0.8} flatShading />
        </mesh>
      ))}
      {/* Gate opening */}
      <mesh position={[0, 0.08, 0.35]}>
        <boxGeometry args={[0.15, 0.16, 0.015]} />
        <meshStandardMaterial color="#616161" roughness={0.6} flatShading />
      </mesh>
      <GroundShadow radius={0.6} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameSkyscraper — Tall modern glass tower
// ---------------------------------------------------------------------------
export function GameSkyscraper({
  position,
}: {
  position: [number, number, number];
}) {
  return (
    <group position={position}>
      {/* Entrance lobby — wider base */}
      <mesh position={[0, 0.1, 0]} castShadow>
        <boxGeometry args={[0.55, 0.2, 0.55]} />
        <meshStandardMaterial color="#607d8b" roughness={0.4} metalness={0.2} flatShading />
      </mesh>
      {/* Main tower */}
      <mesh position={[0, 0.85, 0]} castShadow>
        <boxGeometry args={[0.4, 1.3, 0.4]} />
        <meshStandardMaterial color="#78909c" roughness={0.3} metalness={0.4} flatShading />
      </mesh>
      {/* Floor separators — many thin dark lines */}
      {Array.from({ length: 12 }, (_, i) => 0.25 + i * 0.1).map((y, i) => (
        <mesh key={`floor-${i}`} position={[0, y, 0.205]}>
          <boxGeometry args={[0.42, 0.008, 0.005]} />
          <meshStandardMaterial color="#37474f" roughness={0.8} flatShading />
        </mesh>
      ))}
      {/* Emissive windows — scattered pattern */}
      {[
        [0.1, 0.35], [-0.1, 0.55], [0.12, 0.75], [-0.08, 0.95],
        [0.05, 1.15], [-0.12, 0.45], [0.08, 0.65], [-0.05, 0.85],
        [0.14, 1.05], [-0.1, 1.25], [0.0, 0.3], [-0.14, 0.7],
        [0.06, 1.35], [-0.08, 1.1], [0.12, 0.5],
      ].map(([x, y], i) => (
        <mesh key={`skwin-${i}`} position={[x, y, 0.206]}>
          <boxGeometry args={[0.04, 0.035, 0.005]} />
          <meshStandardMaterial color="#ffee58" emissive="#ffee58" emissiveIntensity={0.35} flatShading />
        </mesh>
      ))}
      {/* Crown lighting ring near top */}
      {[-0.2, 0, 0.2].map((x, i) => (
        <mesh key={`crown-${i}`} position={[x, 1.42, 0.205]}>
          <boxGeometry args={[0.04, 0.02, 0.005]} />
          <meshStandardMaterial color="#4dd0e1" emissive="#4dd0e1" emissiveIntensity={0.5} flatShading />
        </mesh>
      ))}
      {/* Antenna/spire on top */}
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.005, 0.015, 0.25, 4]} />
        <meshStandardMaterial color="#9e9e9e" roughness={0.4} metalness={0.4} flatShading />
      </mesh>
      {/* Antenna tip sphere */}
      <mesh position={[0, 1.73, 0]}>
        <sphereGeometry args={[0.015, 6, 5]} />
        <meshStandardMaterial color="#ef5350" emissive="#ef5350" emissiveIntensity={0.5} flatShading />
      </mesh>
      {/* Helipad on roof */}
      <mesh position={[0, 1.51, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.08, 10]} />
        <meshStandardMaterial color="#ffeb3b" roughness={0.7} flatShading />
      </mesh>
      {/* Helipad H */}
      <mesh position={[0, 1.515, 0]}>
        <boxGeometry args={[0.04, 0.005, 0.008]} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </mesh>
      <mesh position={[-0.015, 1.515, 0]}>
        <boxGeometry args={[0.008, 0.005, 0.04]} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </mesh>
      <mesh position={[0.015, 1.515, 0]}>
        <boxGeometry args={[0.008, 0.005, 0.04]} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </mesh>
      <GroundShadow radius={0.45} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// GameAirport — Aviation hub with control tower and runway
// ---------------------------------------------------------------------------
export function GameAirport({
  position,
}: {
  position: [number, number, number];
}) {
  const radarRef = useRef<Mesh>(null);
  useFrame((_, delta) => {
    if (radarRef.current) radarRef.current.rotation.y += delta * 1.5;
  });

  return (
    <group position={position}>
      {/* Terminal building — long flat */}
      <mesh position={[0, 0.15, 0]} castShadow>
        <boxGeometry args={[1.2, 0.3, 0.5]} />
        <meshStandardMaterial color="#e0e0e0" roughness={0.5} flatShading />
      </mesh>
      {/* Glass facade — blue-tint windows */}
      {Array.from({ length: 8 }, (_, i) => -0.5 + i * 0.14).map((x, i) => (
        <mesh key={`twin-${i}`} position={[x, 0.18, 0.256]}>
          <boxGeometry args={[0.08, 0.12, 0.005]} />
          <meshStandardMaterial color="#4fc3f7" emissive="#4fc3f7" emissiveIntensity={0.2} flatShading />
        </mesh>
      ))}
      {/* Control tower — on left end */}
      <mesh position={[-0.5, 0.45, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.07, 0.6, 8]} />
        <meshStandardMaterial color="#bdbdbd" roughness={0.5} flatShading />
      </mesh>
      {/* Observation deck — wider cylinder at top */}
      <mesh position={[-0.5, 0.78, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.06, 0.08, 8]} />
        <meshStandardMaterial color="#90a4ae" roughness={0.4} metalness={0.2} flatShading />
      </mesh>
      {/* Observation windows */}
      <mesh position={[-0.5, 0.78, 0.08]}>
        <boxGeometry args={[0.12, 0.04, 0.005]} />
        <meshStandardMaterial color="#4fc3f7" emissive="#4fc3f7" emissiveIntensity={0.3} flatShading />
      </mesh>
      {/* Radar dish on tower — rotating */}
      <mesh ref={radarRef} position={[-0.5, 0.88, 0]} castShadow>
        <coneGeometry args={[0.04, 0.02, 8]} />
        <meshStandardMaterial color="#9e9e9e" roughness={0.4} metalness={0.3} flatShading />
      </mesh>
      {/* Runway — long thin grey strip */}
      <mesh position={[0.3, 0.015, 0.45]} castShadow>
        <boxGeometry args={[1.0, 0.01, 0.15]} />
        <meshStandardMaterial color="#616161" roughness={0.8} flatShading />
      </mesh>
      {/* Runway center line */}
      {Array.from({ length: 6 }, (_, i) => -0.1 + i * 0.15).map((x, i) => (
        <mesh key={`rline-${i}`} position={[x, 0.025, 0.45]}>
          <boxGeometry args={[0.06, 0.005, 0.015]} />
          <meshStandardMaterial color="#ffffff" roughness={0.7} flatShading />
        </mesh>
      ))}
      {/* Airplane on runway */}
      {/* Fuselage */}
      <mesh position={[0.5, 0.06, 0.45]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.2, 6]} />
        <meshStandardMaterial color="#ffffff" roughness={0.4} flatShading />
      </mesh>
      {/* Wings — delta shape */}
      <mesh position={[0.5, 0.06, 0.45]} castShadow>
        <boxGeometry args={[0.06, 0.008, 0.2]} />
        <meshStandardMaterial color="#e0e0e0" roughness={0.4} flatShading />
      </mesh>
      {/* Tail fin */}
      <mesh position={[0.4, 0.1, 0.45]} castShadow>
        <boxGeometry args={[0.03, 0.06, 0.008]} />
        <meshStandardMaterial color="#e0e0e0" roughness={0.4} flatShading />
      </mesh>
      {/* Windsock pole */}
      <mesh position={[0.7, 0.1, 0.55]} castShadow>
        <cylinderGeometry args={[0.005, 0.005, 0.2, 4]} />
        <meshStandardMaterial color="#9e9e9e" roughness={0.5} flatShading />
      </mesh>
      {/* Windsock cone */}
      <mesh position={[0.72, 0.19, 0.55]} rotation={[0, 0, Math.PI / 2]}>
        <coneGeometry args={[0.015, 0.06, 6]} />
        <meshStandardMaterial color="#ff9800" roughness={0.7} flatShading />
      </mesh>
      <GroundShadow radius={0.7} />
    </group>
  );
}
