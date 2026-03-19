import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Mesh } from "three";

// ---------------------------------------------------------------------------
// Constants — match the main island
// ---------------------------------------------------------------------------

const ISLAND_BASE_Y = -2.2;
const HEX_SIZE = 1;
const HEX_HEIGHT_UNIT = 0.4;
const ISLAND_OFFSET_X = 25;

// ---------------------------------------------------------------------------
// Hex math (local copy, offset to the right)
// ---------------------------------------------------------------------------

function hexToWorldOffset(q: number, r: number): [number, number, number] {
  const x = ISLAND_OFFSET_X + HEX_SIZE * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
  const z = HEX_SIZE * (3 / 2) * r;
  return [x, ISLAND_BASE_Y, z];
}

function hexToWorldRaw(q: number, r: number): [number, number] {
  const x = ISLAND_OFFSET_X + HEX_SIZE * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r);
  const z = HEX_SIZE * (3 / 2) * r;
  return [x, z];
}

// Seeded random matching the main island style
function seededRandom(q: number, r: number, index: number): number {
  const seed = q * 73856093 + r * 19349663 + index * 83492791;
  const x = Math.sin(seed) * 43758.5453;
  return x - Math.floor(x);
}

// ---------------------------------------------------------------------------
// Tile definitions — ~48 hex tiles forming a larger island shape
// ---------------------------------------------------------------------------

type District = "residential" | "commercial" | "industrial" | "civic" | "farm" | "park" | "port" | "railway";

interface MockTile {
  q: number;
  r: number;
  elevation: number;
  terrain: "grass" | "forest" | "rock";
  district: District;
  ownerColor: string;
  isEdge: boolean;
}

const OWNER_COLORS = ["#b45309", "#15803d", "#1d4ed8"];

function buildTileMap(): MockTile[] {
  // Define hex coords in a roughly circular island shape
  // Center ring, then expanding outward
  const tileCoords: { q: number; r: number; district: District }[] = [
    // Center — civic (3 tiles)
    { q: 0, r: 0, district: "civic" },
    { q: 1, r: 0, district: "civic" },
    { q: 0, r: 1, district: "civic" },

    // Residential cluster — upper-left (8 tiles)
    { q: -2, r: 0, district: "residential" },
    { q: -1, r: 0, district: "residential" },
    { q: -2, r: 1, district: "residential" },
    { q: -1, r: 1, district: "residential" },
    { q: -3, r: 1, district: "residential" },
    { q: -3, r: 2, district: "residential" },
    { q: -2, r: 2, district: "residential" },
    { q: -1, r: 2, district: "residential" },

    // Commercial cluster — right of center (5 tiles)
    { q: 2, r: 0, district: "commercial" },
    { q: 2, r: -1, district: "commercial" },
    { q: 3, r: -1, district: "commercial" },
    { q: 3, r: -2, district: "commercial" },
    { q: 1, r: 1, district: "commercial" },

    // Industrial — lower-right (4 tiles)
    { q: 2, r: 1, district: "industrial" },
    { q: 3, r: 0, district: "industrial" },
    { q: 3, r: 1, district: "industrial" },
    { q: 4, r: 0, district: "industrial" },

    // Farm district — far left edge (6 tiles)
    { q: -4, r: 2, district: "farm" },
    { q: -4, r: 3, district: "farm" },
    { q: -3, r: 3, district: "farm" },
    { q: -3, r: 0, district: "farm" },
    { q: -4, r: 1, district: "farm" },
    { q: -2, r: 3, district: "farm" },

    // Park area (3 tiles)
    { q: 0, r: -1, district: "park" },
    { q: 1, r: -1, district: "park" },
    { q: -1, r: -1, district: "park" },

    // Port — single tile at bottom edge
    { q: 1, r: 2, district: "port" },
    { q: 0, r: 2, district: "port" },

    // Railway edge tiles (6 tiles along the lower/right edge)
    { q: 4, r: -1, district: "railway" },
    { q: 4, r: -2, district: "railway" },
    { q: 2, r: 2, district: "railway" },
    { q: 3, r: 2, district: "railway" },

    // Fill tiles for shape
    { q: 1, r: -2, district: "park" },
    { q: 0, r: -2, district: "park" },
    { q: -1, r: -2, district: "residential" },
    { q: -2, r: -1, district: "residential" },
    { q: 2, r: -2, district: "commercial" },
    { q: -1, r: 3, district: "farm" },
  ];

  const tileSet = new Set(tileCoords.map((t) => `${t.q},${t.r}`));
  const directions = [
    { q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 },
    { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 },
  ];

  return tileCoords.map((tc, i) => {
    const neighborCount = directions.filter((d) =>
      tileSet.has(`${tc.q + d.q},${tc.r + d.r}`)
    ).length;
    const isEdge = neighborCount < 6;
    const elevation = isEdge ? 1 + seededRandom(tc.q, tc.r, 42) * 0.5 : 1.5 + seededRandom(tc.q, tc.r, 43) * 0.5;

    let terrain: "grass" | "forest" | "rock" = "grass";
    if (tc.district === "park") terrain = "forest";
    if (tc.district === "industrial") terrain = "rock";
    if (tc.district === "farm") terrain = "grass";

    return {
      ...tc,
      elevation,
      terrain,
      ownerColor: OWNER_COLORS[i % OWNER_COLORS.length],
      isEdge,
    };
  });
}

// ---------------------------------------------------------------------------
// Sub-components for each district type
// ---------------------------------------------------------------------------

/** Small low-poly house */
function SmallHouse({ position, color, twoStory }: { position: [number, number, number]; color: string; twoStory?: boolean }) {
  const h = twoStory ? 0.7 : 0.4;
  return (
    <group position={position}>
      <mesh position={[0, h / 2, 0]} castShadow>
        <boxGeometry args={[0.4, h, 0.4]} />
        <meshStandardMaterial color={color} roughness={0.8} flatShading />
      </mesh>
      <mesh position={[0, h + 0.15, 0]} castShadow>
        <coneGeometry args={[0.32, 0.3, 4]} />
        <meshStandardMaterial color="#92400e" roughness={0.8} flatShading />
      </mesh>
    </group>
  );
}

/** Fence around a yard */
function Fence({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* 4 fence sides */}
      <mesh position={[0, 0.06, 0.3]} castShadow>
        <boxGeometry args={[0.6, 0.12, 0.02]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 0.06, -0.3]} castShadow>
        <boxGeometry args={[0.6, 0.12, 0.02]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0.3, 0.06, 0]} castShadow>
        <boxGeometry args={[0.02, 0.12, 0.6]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[-0.3, 0.06, 0]} castShadow>
        <boxGeometry args={[0.02, 0.12, 0.6]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} flatShading />
      </mesh>
    </group>
  );
}

function ResidentialBuildings({ surfaceY, q, r }: { surfaceY: number; q: number; r: number }) {
  const variant = Math.floor(seededRandom(q, r, 1000) * 3);
  const houseColors = ["#fef3c7", "#d6b68f", "#c77d4f"];
  const color = houseColors[variant];
  const twoStory = seededRandom(q, r, 1001) > 0.5;
  const hasFence = seededRandom(q, r, 1002) > 0.5;
  const offsetX = (seededRandom(q, r, 1003) - 0.5) * 0.2;
  const offsetZ = (seededRandom(q, r, 1004) - 0.5) * 0.2;

  return (
    <group position={[0, surfaceY, 0]}>
      <SmallHouse position={[offsetX, 0, offsetZ]} color={color} twoStory={twoStory} />
      {hasFence && <Fence position={[offsetX, 0, offsetZ]} />}
    </group>
  );
}

/** Shop with awning */
function Shop({ position, color, awningColor }: { position: [number, number, number]; color: string; awningColor: string }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.6, 0.5, 0.5]} />
        <meshStandardMaterial color={color} roughness={0.7} flatShading />
      </mesh>
      {/* Awning */}
      <mesh position={[0, 0.4, 0.3]} castShadow>
        <boxGeometry args={[0.55, 0.03, 0.2]} />
        <meshStandardMaterial color={awningColor} roughness={0.6} flatShading />
      </mesh>
    </group>
  );
}

/** Market stall — 4 poles + flat roof */
function MarketStall({ position }: { position: [number, number, number] }) {
  const polePositions: [number, number, number][] = [
    [-0.2, 0.2, -0.2], [0.2, 0.2, -0.2], [-0.2, 0.2, 0.2], [0.2, 0.2, 0.2],
  ];
  return (
    <group position={position}>
      {polePositions.map((p, i) => (
        <mesh key={i} position={p} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.4, 4]} />
          <meshStandardMaterial color="#78350f" roughness={0.9} flatShading />
        </mesh>
      ))}
      <mesh position={[0, 0.42, 0]} castShadow>
        <boxGeometry args={[0.5, 0.03, 0.5]} />
        <meshStandardMaterial color="#a16207" roughness={0.7} flatShading />
      </mesh>
    </group>
  );
}

/** Tavern with chimney + smoke puffs */
function Tavern({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.7, 0.6, 0.55]} />
        <meshStandardMaterial color="#92400e" roughness={0.8} flatShading />
      </mesh>
      <mesh position={[0, 0.75, 0]} castShadow>
        <coneGeometry args={[0.5, 0.35, 4]} />
        <meshStandardMaterial color="#78350f" roughness={0.85} flatShading />
      </mesh>
      {/* Chimney */}
      <mesh position={[0.25, 0.8, 0.1]} castShadow>
        <boxGeometry args={[0.1, 0.25, 0.1]} />
        <meshStandardMaterial color="#57534e" roughness={0.9} flatShading />
      </mesh>
      {/* Smoke puffs */}
      <mesh position={[0.25, 1.0, 0.1]}>
        <sphereGeometry args={[0.04, 5, 5]} />
        <meshStandardMaterial color="#9ca3af" transparent opacity={0.5} flatShading />
      </mesh>
      <mesh position={[0.27, 1.1, 0.12]}>
        <sphereGeometry args={[0.035, 5, 5]} />
        <meshStandardMaterial color="#d1d5db" transparent opacity={0.4} flatShading />
      </mesh>
      <mesh position={[0.23, 1.18, 0.09]}>
        <sphereGeometry args={[0.03, 5, 5]} />
        <meshStandardMaterial color="#e5e7eb" transparent opacity={0.3} flatShading />
      </mesh>
    </group>
  );
}

function CommercialBuildings({ surfaceY, q, r }: { surfaceY: number; q: number; r: number }) {
  const variant = Math.floor(seededRandom(q, r, 2000) * 3);
  const shopColors = ["#fef3c7", "#e7e5e4", "#d6b68f"];
  const awningColors = ["#991b1b", "#1e3a5f", "#15803d"];

  return (
    <group position={[0, surfaceY, 0]}>
      {variant === 0 && <Shop position={[0, 0, 0]} color={shopColors[0]} awningColor={awningColors[0]} />}
      {variant === 1 && <MarketStall position={[0, 0, 0]} />}
      {variant === 2 && <Tavern position={[0, 0, 0]} />}
    </group>
  );
}

function Factory({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.8, 0.6, 0.6]} />
        <meshStandardMaterial color="#57534e" roughness={0.9} flatShading />
      </mesh>
      {/* Tall chimney */}
      <mesh position={[0.3, 0.8, 0.2]} castShadow>
        <cylinderGeometry args={[0.05, 0.06, 1.0, 6]} />
        <meshStandardMaterial color="#44403c" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[-0.2, 0.7, -0.15]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 0.8, 6]} />
        <meshStandardMaterial color="#44403c" roughness={0.95} flatShading />
      </mesh>
    </group>
  );
}

function Warehouse({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[1.0, 0.4, 0.5]} />
        <meshStandardMaterial color="#78716c" roughness={0.9} flatShading />
      </mesh>
    </group>
  );
}

function IndustrialBuildings({ surfaceY, q, r }: { surfaceY: number; q: number; r: number }) {
  const variant = Math.floor(seededRandom(q, r, 3000) * 3);
  return (
    <group position={[0, surfaceY, 0]}>
      {variant === 0 && <Factory position={[0, 0, 0]} />}
      {variant === 1 && <Warehouse position={[0, 0, 0]} />}
      {variant === 2 && (
        <>
          {/* Forge / sawmill hybrid */}
          <mesh position={[0, 0.25, 0]} castShadow>
            <boxGeometry args={[0.7, 0.5, 0.5]} />
            <meshStandardMaterial color="#a16207" roughness={0.8} flatShading />
          </mesh>
          <mesh position={[0.4, 0.5, 0]} rotation={[0, 0, Math.PI / 4]} castShadow>
            <cylinderGeometry args={[0.18, 0.18, 0.03, 8]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.3} flatShading />
          </mesh>
        </>
      )}
    </group>
  );
}

function TownHall({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Main building */}
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.9, 0.7, 0.7]} />
        <meshStandardMaterial color="#d6d3d1" roughness={0.6} flatShading />
      </mesh>
      {/* Dome on top */}
      <mesh position={[0, 0.8, 0]} castShadow>
        <sphereGeometry args={[0.3, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#a8a29e" roughness={0.5} flatShading />
      </mesh>
      {/* Front columns */}
      {[-0.25, 0, 0.25].map((xOff, i) => (
        <mesh key={i} position={[xOff, 0.3, 0.38]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, 0.6, 6]} />
          <meshStandardMaterial color="#e7e5e4" roughness={0.5} flatShading />
        </mesh>
      ))}
    </group>
  );
}

function Watchtower({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.75, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.18, 1.5, 6]} />
        <meshStandardMaterial color="#78716c" roughness={0.9} flatShading />
      </mesh>
      {/* Platform on top */}
      <mesh position={[0, 1.55, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.22, 0.1, 6]} />
        <meshStandardMaterial color="#57534e" roughness={0.85} flatShading />
      </mesh>
      {/* Railing posts */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const angle = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(angle) * 0.22, 1.65, Math.sin(angle) * 0.22]} castShadow>
            <boxGeometry args={[0.02, 0.12, 0.02]} />
            <meshStandardMaterial color="#44403c" roughness={0.9} flatShading />
          </mesh>
        );
      })}
    </group>
  );
}

function CivicBuildings({ surfaceY, q, r }: { surfaceY: number; q: number; r: number }) {
  const variant = Math.floor(seededRandom(q, r, 4000) * 3);
  return (
    <group position={[0, surfaceY, 0]}>
      {variant === 0 && <TownHall position={[0, 0, 0]} />}
      {variant === 1 && <Watchtower position={[0, 0, 0]} />}
      {variant === 2 && <TownHall position={[0, 0, 0]} />}
    </group>
  );
}

function FarmPlot({ position, q, r }: { position: [number, number, number]; q: number; r: number }) {
  const rows = 4 + Math.floor(seededRandom(q, r, 5010) * 3);
  return (
    <group position={position}>
      {Array.from({ length: rows }).map((_, i) => {
        const z = -0.3 + (i / (rows - 1)) * 0.6;
        const greenShift = Math.floor(seededRandom(q, r, 5020 + i) * 60);
        return (
          <mesh key={i} position={[0, 0.08, z]} castShadow>
            <boxGeometry args={[0.7, 0.12, 0.08]} />
            <meshStandardMaterial color={`rgb(${80 + greenShift}, ${160 + greenShift / 2}, 16)`} roughness={0.9} flatShading />
          </mesh>
        );
      })}
    </group>
  );
}

function GrainSilo({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.6, 8]} />
        <meshStandardMaterial color="#d6b68f" roughness={0.8} flatShading />
      </mesh>
      <mesh position={[0, 0.65, 0]} castShadow>
        <coneGeometry args={[0.22, 0.15, 8]} />
        <meshStandardMaterial color="#92400e" roughness={0.85} flatShading />
      </mesh>
    </group>
  );
}

/** Windmill with rotating blades */
function Windmill() {
  const bladesRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (bladesRef.current) {
      bladesRef.current.rotation.z = clock.getElapsedTime() * 0.5;
    }
  });

  return (
    <group>
      {/* Base building */}
      <mesh position={[0, 0.35, 0]} castShadow>
        <boxGeometry args={[0.4, 0.7, 0.4]} />
        <meshStandardMaterial color="#d6b68f" roughness={0.8} flatShading />
      </mesh>
      {/* Roof */}
      <mesh position={[0, 0.8, 0]} castShadow>
        <coneGeometry args={[0.32, 0.3, 4]} />
        <meshStandardMaterial color="#78350f" roughness={0.85} flatShading />
      </mesh>
      {/* Blade hub */}
      <group position={[0, 0.7, 0.22]}>
        <mesh ref={bladesRef}>
          {/* 4 blades as flat rectangles */}
          {[0, 1, 2, 3].map((i) => {
            const angle = (i / 4) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(angle) * 0.25, Math.sin(angle) * 0.25, 0]} rotation={[0, 0, angle]}>
                <boxGeometry args={[0.08, 0.4, 0.015]} />
                <meshStandardMaterial color="#e7e5e4" roughness={0.7} flatShading />
              </mesh>
            );
          })}
        </mesh>
      </group>
    </group>
  );
}

function FarmBuildings({ surfaceY, q, r }: { surfaceY: number; q: number; r: number }) {
  const variant = Math.floor(seededRandom(q, r, 5000) * 3);
  return (
    <group position={[0, surfaceY, 0]}>
      {variant === 0 && <FarmPlot position={[0, 0, 0]} q={q} r={r} />}
      {variant === 1 && <Windmill />}
      {variant === 2 && <GrainSilo position={[0, 0, 0]} />}
    </group>
  );
}

/** Low-poly tree (reusing the ForestDecoration style) */
function Tree({ position, height }: { position: [number, number, number]; height: number }) {
  const trunkH = height * 0.4;
  const layers = 3;
  return (
    <group position={position}>
      <mesh position={[0, trunkH / 2, 0]}>
        <cylinderGeometry args={[0.03, 0.04, trunkH, 5]} />
        <meshStandardMaterial color="#5c3a1e" flatShading />
      </mesh>
      {Array.from({ length: layers }).map((_, li) => {
        const layerY = trunkH + li * (height * 0.25);
        const radius = 0.18 - li * 0.04;
        const coneH = height * 0.35;
        const shade = 20 + li * 15;
        return (
          <mesh key={li} position={[0, layerY, 0]}>
            <coneGeometry args={[radius, coneH, 6]} />
            <meshStandardMaterial color={`rgb(${shade}, ${100 + shade}, ${shade})`} flatShading />
          </mesh>
        );
      })}
    </group>
  );
}

function ParkArea({ surfaceY, q, r }: { surfaceY: number; q: number; r: number }) {
  const trees = useMemo(() => {
    const count = 3 + Math.floor(seededRandom(q, r, 6000) * 3);
    return Array.from({ length: count }).map((_, i) => {
      const angle = seededRandom(q, r, 6010 + i * 3) * Math.PI * 2;
      const dist = 0.15 + seededRandom(q, r, 6011 + i * 3) * 0.5;
      const h = 0.4 + seededRandom(q, r, 6012 + i * 3) * 0.3;
      return {
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        height: h,
      };
    });
  }, [q, r]);

  const hasPond = seededRandom(q, r, 6100) > 0.5;

  return (
    <group position={[0, surfaceY, 0]}>
      {trees.map((t, i) => (
        <Tree key={i} position={[t.x, 0, t.z]} height={t.height} />
      ))}
      {hasPond && (
        <mesh position={[0.1, 0.01, -0.1]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.2, 8]} />
          <meshStandardMaterial color="#3b82f6" transparent opacity={0.6} metalness={0.3} roughness={0.2} flatShading />
        </mesh>
      )}
    </group>
  );
}

/** Dock extending over the water */
function PortDock({ surfaceY }: { surfaceY: number }) {
  return (
    <group position={[0, surfaceY, 0]}>
      {/* Wooden dock platform */}
      <mesh position={[0, 0.02, 0.6]} castShadow>
        <boxGeometry args={[0.6, 0.04, 0.8]} />
        <meshStandardMaterial color="#92400e" roughness={0.9} flatShading />
      </mesh>
      {/* Dock support posts */}
      {[[-0.25, -0.2, 0.5], [0.25, -0.2, 0.5], [-0.25, -0.2, 0.9], [0.25, -0.2, 0.9]].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 0.5, 5]} />
          <meshStandardMaterial color="#78350f" roughness={0.95} flatShading />
        </mesh>
      ))}
      {/* Small boat */}
      <mesh position={[0.4, -0.1, 0.8]} scale={[0.25, 0.08, 0.12]} castShadow>
        <sphereGeometry args={[1, 6, 4]} />
        <meshStandardMaterial color="#5c3a1e" roughness={0.8} flatShading />
      </mesh>
      {/* Boat mast */}
      <mesh position={[0.4, 0.1, 0.8]} castShadow>
        <cylinderGeometry args={[0.01, 0.01, 0.3, 4]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} flatShading />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Road Network
// ---------------------------------------------------------------------------

interface RoadSegment {
  fromQ: number; fromR: number;
  toQ: number; toR: number;
}

function buildRoadNetwork(): RoadSegment[] {
  // Main road through center + branches
  return [
    // Main road: left to right through center
    { fromQ: -3, fromR: 1, toQ: -2, toR: 1 },
    { fromQ: -2, fromR: 1, toQ: -1, toR: 1 },
    { fromQ: -1, fromR: 1, toQ: 0, toR: 1 },
    { fromQ: 0, fromR: 1, toQ: 1, toR: 1 },
    { fromQ: 1, fromR: 1, toQ: 2, toR: 1 },
    { fromQ: 2, fromR: 1, toQ: 3, toR: 1 },

    // Branch up to civic center
    { fromQ: 0, fromR: 1, toQ: 0, toR: 0 },
    { fromQ: 0, fromR: 0, toQ: 1, toR: 0 },

    // Branch up to commercial
    { fromQ: 1, fromR: 0, toQ: 2, toR: 0 },
    { fromQ: 2, fromR: 0, toQ: 2, toR: -1 },
    { fromQ: 2, fromR: -1, toQ: 3, toR: -1 },

    // Branch to residential
    { fromQ: -1, fromR: 1, toQ: -2, toR: 1 },
    { fromQ: -2, fromR: 1, toQ: -2, toR: 0 },
    { fromQ: -2, fromR: 0, toQ: -1, toR: 0 },

    // Branch to farms
    { fromQ: -3, fromR: 1, toQ: -4, toR: 2 },
    { fromQ: -4, fromR: 2, toQ: -4, toR: 3 },

    // Branch to port
    { fromQ: 1, fromR: 1, toQ: 1, toR: 2 },

    // Branch to industrial
    { fromQ: 3, fromR: 0, toQ: 4, toR: 0 },
    { fromQ: 2, fromR: 1, toQ: 3, toR: 0 },

    // Branch to park
    { fromQ: 0, fromR: 0, toQ: 0, toR: -1 },
    { fromQ: 0, fromR: -1, toQ: 1, toR: -1 },
  ];
}

function RoadNetwork({ tileElevations }: { tileElevations: Map<string, number> }) {
  const roads = useMemo(() => buildRoadNetwork(), []);

  return (
    <group>
      {roads.map((road, i) => {
        const [x1, z1] = hexToWorldRaw(road.fromQ, road.fromR);
        const [x2, z2] = hexToWorldRaw(road.toQ, road.toR);
        const elev1 = tileElevations.get(`${road.fromQ},${road.fromR}`) ?? 1.5;
        const elev2 = tileElevations.get(`${road.toQ},${road.toR}`) ?? 1.5;
        const avgElev = ((elev1 + elev2) / 2) * HEX_HEIGHT_UNIT;

        const midX = (x1 + x2) / 2;
        const midZ = (z1 + z2) / 2;
        const dx = x2 - x1;
        const dz = z2 - z1;
        const length = Math.sqrt(dx * dx + dz * dz);
        const angle = Math.atan2(dx, dz);

        return (
          <mesh
            key={i}
            position={[midX, ISLAND_BASE_Y + avgElev + 0.01, midZ]}
            rotation={[0, angle, 0]}
            receiveShadow
          >
            <boxGeometry args={[0.18, 0.02, length]} />
            <meshStandardMaterial color="#44403c" roughness={0.95} flatShading />
          </mesh>
        );
      })}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Railway
// ---------------------------------------------------------------------------

interface RailwayPoint {
  x: number;
  z: number;
  y: number;
}

function buildRailwayPath(tileElevations: Map<string, number>): RailwayPoint[] {
  // Railway runs along the right/bottom edge
  const railTiles: [number, number][] = [
    [4, -2], [4, -1], [4, 0], [3, 1], [3, 2], [2, 2],
  ];

  return railTiles.map(([q, r]) => {
    const [x, z] = hexToWorldRaw(q, r);
    const elev = tileElevations.get(`${q},${r}`) ?? 1.5;
    return { x, z, y: ISLAND_BASE_Y + elev * HEX_HEIGHT_UNIT + 0.02 };
  });
}

function Railway({ tileElevations }: { tileElevations: Map<string, number> }) {
  const path = useMemo(() => buildRailwayPath(tileElevations), [tileElevations]);

  return (
    <group>
      {path.map((point, i) => {
        if (i >= path.length - 1) return null;
        const next = path[i + 1];
        const midX = (point.x + next.x) / 2;
        const midZ = (point.z + next.z) / 2;
        const midY = (point.y + next.y) / 2;
        const dx = next.x - point.x;
        const dz = next.z - point.z;
        const length = Math.sqrt(dx * dx + dz * dz);
        const angle = Math.atan2(dx, dz);

        // Cross ties
        const tieCount = Math.floor(length / 0.15);
        const ties = Array.from({ length: tieCount }).map((_, ti) => {
          const t = (ti + 0.5) / tieCount;
          const tx = point.x + dx * t;
          const tz = point.z + dz * t;
          const ty = point.y + (next.y - point.y) * t;
          return { tx, tz, ty };
        });

        return (
          <group key={i}>
            {/* Left rail */}
            <mesh position={[midX + Math.cos(angle + Math.PI / 2) * 0.06, midY, midZ + Math.sin(angle + Math.PI / 2) * 0.06]} rotation={[0, angle, 0]}>
              <cylinderGeometry args={[0.02, 0.02, length, 4]} />
              <meshStandardMaterial color="#44403c" roughness={0.8} metalness={0.3} flatShading />
            </mesh>
            {/* Right rail */}
            <mesh position={[midX - Math.cos(angle + Math.PI / 2) * 0.06, midY, midZ - Math.sin(angle + Math.PI / 2) * 0.06]} rotation={[0, angle, 0]}>
              <cylinderGeometry args={[0.02, 0.02, length, 4]} />
              <meshStandardMaterial color="#44403c" roughness={0.8} metalness={0.3} flatShading />
            </mesh>
            {/* Cross ties */}
            {ties.map((tie, ti) => (
              <mesh key={ti} position={[tie.tx, tie.ty - 0.01, tie.tz]} rotation={[0, angle + Math.PI / 2, 0]}>
                <boxGeometry args={[0.18, 0.015, 0.04]} />
                <meshStandardMaterial color="#78350f" roughness={0.9} flatShading />
              </mesh>
            ))}
          </group>
        );
      })}
    </group>
  );
}

/** Interpolate position along the railway path at a given distance */
function interpolatePath(
  path: { x: number; y: number; z: number }[],
  progress: number,
  totalSegments: number
): { x: number; y: number; z: number; angle: number } {
  const p = progress % (totalSegments * 2);
  let seg: number;
  let frac: number;

  if (p < totalSegments) {
    seg = Math.floor(p);
    frac = p - seg;
  } else {
    const rev = p - totalSegments;
    seg = totalSegments - 1 - Math.floor(rev);
    frac = 1 - (rev - (totalSegments - 1 - seg));
  }

  seg = Math.max(0, Math.min(seg, path.length - 2));
  frac = Math.max(0, Math.min(frac, 1));

  const from = path[seg];
  const to = path[seg + 1];
  const x = from.x + (to.x - from.x) * frac;
  const z = from.z + (to.z - from.z) * frac;
  const y = from.y + (to.y - from.y) * frac;
  const angle = Math.atan2(to.x - from.x, to.z - from.z);

  return { x, y, z, angle };
}

/** Animated train moving along the railway — locomotive + tender + 2 cargo cars */
function Train({ tileElevations }: { tileElevations: Map<string, number> }) {
  const trainGroupRef = useRef<THREE.Group>(null);
  const locomotiveRef = useRef<THREE.Group>(null);
  const tenderRef = useRef<THREE.Group>(null);
  const cargo1Ref = useRef<THREE.Group>(null);
  const cargo2Ref = useRef<THREE.Group>(null);

  const path = useMemo(() => buildRailwayPath(tileElevations), [tileElevations]);
  const totalSegments = path.length > 1 ? path.length - 1 : 1;

  // Car spacing in path-progress units
  const carSpacing = 0.35;

  useFrame(({ clock }) => {
    if (path.length < 2) return;
    const t = clock.getElapsedTime() * 0.12;

    const cars = [
      { ref: locomotiveRef, offset: 0 },
      { ref: tenderRef, offset: carSpacing },
      { ref: cargo1Ref, offset: carSpacing * 2 },
      { ref: cargo2Ref, offset: carSpacing * 3 },
    ];

    for (const car of cars) {
      if (!car.ref.current) continue;
      const pos = interpolatePath(path, t - car.offset, totalSegments);
      car.ref.current.position.set(pos.x, pos.y + 0.06, pos.z);
      car.ref.current.rotation.y = pos.angle;
    }
  });

  return (
    <group ref={trainGroupRef}>
      {/* === Locomotive === */}
      <group ref={locomotiveRef}>
        {/* Main boiler — cylindrical body */}
        <mesh position={[0, 0.1, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 0.32, 8]} />
          <meshStandardMaterial color="#1c1917" roughness={0.6} flatShading />
        </mesh>
        {/* Cab (rear cabin) */}
        <mesh position={[0, 0.12, -0.14]} castShadow>
          <boxGeometry args={[0.16, 0.18, 0.12]} />
          <meshStandardMaterial color="#7f1d1d" roughness={0.7} flatShading />
        </mesh>
        {/* Cab roof */}
        <mesh position={[0, 0.22, -0.14]} castShadow>
          <boxGeometry args={[0.19, 0.02, 0.15]} />
          <meshStandardMaterial color="#292524" roughness={0.8} flatShading />
        </mesh>
        {/* Smokestack / chimney */}
        <mesh position={[0, 0.2, 0.1]} castShadow>
          <cylinderGeometry args={[0.025, 0.035, 0.1, 6]} />
          <meshStandardMaterial color="#292524" roughness={0.8} flatShading />
        </mesh>
        {/* Chimney rim */}
        <mesh position={[0, 0.26, 0.1]}>
          <cylinderGeometry args={[0.04, 0.025, 0.02, 6]} />
          <meshStandardMaterial color="#1c1917" roughness={0.7} flatShading />
        </mesh>
        {/* Front cowcatcher / pilot */}
        <mesh position={[0, 0.03, 0.18]} castShadow>
          <boxGeometry args={[0.14, 0.04, 0.06]} />
          <meshStandardMaterial color="#44403c" roughness={0.9} flatShading />
        </mesh>
        {/* Headlamp */}
        <mesh position={[0, 0.17, 0.17]}>
          <sphereGeometry args={[0.02, 6, 6]} />
          <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={0.8} />
        </mesh>
        {/* Wheels — 3 pairs */}
        {[-0.1, 0, 0.1].map((zOff, i) => (
          <group key={i}>
            <mesh position={[-0.07, 0.025, zOff]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.015, 8]} />
              <meshStandardMaterial color="#44403c" roughness={0.5} flatShading />
            </mesh>
            <mesh position={[0.07, 0.025, zOff]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.015, 8]} />
              <meshStandardMaterial color="#44403c" roughness={0.5} flatShading />
            </mesh>
          </group>
        ))}
        {/* Steam dome */}
        <mesh position={[0, 0.18, 0]} castShadow>
          <sphereGeometry args={[0.04, 6, 6]} />
          <meshStandardMaterial color="#292524" roughness={0.6} flatShading />
        </mesh>
        {/* Side rods (connecting rods) */}
        <mesh position={[-0.075, 0.035, 0]} rotation={[0, 0, 0]}>
          <boxGeometry args={[0.01, 0.01, 0.2]} />
          <meshStandardMaterial color="#78716c" metalness={0.5} roughness={0.3} flatShading />
        </mesh>
        <mesh position={[0.075, 0.035, 0]} rotation={[0, 0, 0]}>
          <boxGeometry args={[0.01, 0.01, 0.2]} />
          <meshStandardMaterial color="#78716c" metalness={0.5} roughness={0.3} flatShading />
        </mesh>
      </group>

      {/* === Tender (coal/water car) === */}
      <group ref={tenderRef}>
        {/* Body */}
        <mesh position={[0, 0.09, 0]} castShadow>
          <boxGeometry args={[0.14, 0.12, 0.22]} />
          <meshStandardMaterial color="#292524" roughness={0.8} flatShading />
        </mesh>
        {/* Coal pile on top */}
        <mesh position={[0, 0.16, 0]}>
          <sphereGeometry args={[0.06, 5, 4]} />
          <meshStandardMaterial color="#1c1917" roughness={1} flatShading />
        </mesh>
        {/* Wheels — 2 pairs */}
        {[-0.06, 0.06].map((zOff, i) => (
          <group key={i}>
            <mesh position={[-0.065, 0.025, zOff]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.012, 8]} />
              <meshStandardMaterial color="#44403c" roughness={0.5} flatShading />
            </mesh>
            <mesh position={[0.065, 0.025, zOff]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.012, 8]} />
              <meshStandardMaterial color="#44403c" roughness={0.5} flatShading />
            </mesh>
          </group>
        ))}
      </group>

      {/* === Cargo Car 1 (covered freight) === */}
      <group ref={cargo1Ref}>
        {/* Body */}
        <mesh position={[0, 0.09, 0]} castShadow>
          <boxGeometry args={[0.13, 0.13, 0.24]} />
          <meshStandardMaterial color="#78550e" roughness={0.85} flatShading />
        </mesh>
        {/* Roof — slight arch */}
        <mesh position={[0, 0.17, 0]} castShadow>
          <boxGeometry args={[0.14, 0.02, 0.25]} />
          <meshStandardMaterial color="#5c4033" roughness={0.9} flatShading />
        </mesh>
        {/* Door marking */}
        <mesh position={[0.067, 0.08, 0]}>
          <boxGeometry args={[0.005, 0.08, 0.1]} />
          <meshStandardMaterial color="#5c3a1e" roughness={0.9} flatShading />
        </mesh>
        {/* Wheels — 2 pairs */}
        {[-0.07, 0.07].map((zOff, i) => (
          <group key={i}>
            <mesh position={[-0.06, 0.02, zOff]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.01, 8]} />
              <meshStandardMaterial color="#44403c" roughness={0.5} flatShading />
            </mesh>
            <mesh position={[0.06, 0.02, zOff]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.01, 8]} />
              <meshStandardMaterial color="#44403c" roughness={0.5} flatShading />
            </mesh>
          </group>
        ))}
      </group>

      {/* === Cargo Car 2 (open top / lumber) === */}
      <group ref={cargo2Ref}>
        {/* Flatbed base */}
        <mesh position={[0, 0.04, 0]} castShadow>
          <boxGeometry args={[0.13, 0.03, 0.24]} />
          <meshStandardMaterial color="#5c4033" roughness={0.9} flatShading />
        </mesh>
        {/* Side walls (low) */}
        <mesh position={[-0.065, 0.07, 0]}>
          <boxGeometry args={[0.01, 0.05, 0.24]} />
          <meshStandardMaterial color="#6b3e1a" roughness={0.9} flatShading />
        </mesh>
        <mesh position={[0.065, 0.07, 0]}>
          <boxGeometry args={[0.01, 0.05, 0.24]} />
          <meshStandardMaterial color="#6b3e1a" roughness={0.9} flatShading />
        </mesh>
        {/* End walls */}
        <mesh position={[0, 0.07, 0.12]}>
          <boxGeometry args={[0.13, 0.05, 0.01]} />
          <meshStandardMaterial color="#6b3e1a" roughness={0.9} flatShading />
        </mesh>
        <mesh position={[0, 0.07, -0.12]}>
          <boxGeometry args={[0.13, 0.05, 0.01]} />
          <meshStandardMaterial color="#6b3e1a" roughness={0.9} flatShading />
        </mesh>
        {/* Lumber cargo — stacked logs */}
        {[-0.03, 0, 0.03].map((xOff, i) => (
          <mesh key={i} position={[xOff, 0.08, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.015, 0.015, 0.08, 5]} />
            <meshStandardMaterial color="#8B6914" roughness={0.9} flatShading />
          </mesh>
        ))}
        {[-0.015, 0.015].map((xOff, i) => (
          <mesh key={`top${i}`} position={[xOff, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.015, 0.015, 0.08, 5]} />
            <meshStandardMaterial color="#9a7b2c" roughness={0.9} flatShading />
          </mesh>
        ))}
        {/* Wheels — 2 pairs */}
        {[-0.07, 0.07].map((zOff, i) => (
          <group key={i}>
            <mesh position={[-0.06, 0.02, zOff]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.01, 8]} />
              <meshStandardMaterial color="#44403c" roughness={0.5} flatShading />
            </mesh>
            <mesh position={[0.06, 0.02, zOff]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.01, 8]} />
              <meshStandardMaterial color="#44403c" roughness={0.5} flatShading />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Traffic — animated vehicles on roads
// ---------------------------------------------------------------------------

interface VehicleRoute {
  fromQ: number; fromR: number;
  toQ: number; toR: number;
  color: string;
  speed: number;
  offset: number;
}

function TrafficVehicle({ route, tileElevations }: { route: VehicleRoute; tileElevations: Map<string, number> }) {
  const meshRef = useRef<Mesh>(null);
  const [x1, z1] = hexToWorldRaw(route.fromQ, route.fromR);
  const [x2, z2] = hexToWorldRaw(route.toQ, route.toR);
  const elev1 = (tileElevations.get(`${route.fromQ},${route.fromR}`) ?? 1.5) * HEX_HEIGHT_UNIT;
  const elev2 = (tileElevations.get(`${route.toQ},${route.toR}`) ?? 1.5) * HEX_HEIGHT_UNIT;

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const t = (Math.sin(clock.getElapsedTime() * route.speed + route.offset) + 1) / 2;
    const x = x1 + (x2 - x1) * t;
    const z = z1 + (z2 - z1) * t;
    const y = ISLAND_BASE_Y + elev1 + (elev2 - elev1) * t + 0.06;
    meshRef.current.position.set(x, y, z);

    const angle = Math.atan2(x2 - x1, z2 - z1);
    meshRef.current.rotation.y = angle;
  });

  return (
    <mesh ref={meshRef} castShadow>
      <boxGeometry args={[0.06, 0.06, 0.08]} />
      <meshStandardMaterial color={route.color} roughness={0.7} flatShading />
    </mesh>
  );
}

function Traffic({ tileElevations }: { tileElevations: Map<string, number> }) {
  const routes: VehicleRoute[] = useMemo(() => [
    { fromQ: -2, fromR: 1, toQ: 0, toR: 1, color: "#78350f", speed: 0.6, offset: 0 },
    { fromQ: 0, fromR: 1, toQ: 2, toR: 1, color: "#14532d", speed: 0.5, offset: 1.5 },
    { fromQ: 0, fromR: 0, toQ: 2, toR: 0, color: "#1e3a5f", speed: 0.7, offset: 3.0 },
    { fromQ: 2, fromR: 1, toQ: 3, toR: 0, color: "#78350f", speed: 0.55, offset: 4.5 },
    { fromQ: -3, fromR: 1, toQ: -4, toR: 2, color: "#44403c", speed: 0.4, offset: 2.0 },
  ], []);

  return (
    <group>
      {routes.map((route, i) => (
        <TrafficVehicle key={i} route={route} tileElevations={tileElevations} />
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Scattered roadside trees
// ---------------------------------------------------------------------------

function RoadsideTrees({ tileElevations }: { tileElevations: Map<string, number> }) {
  const treePositions = useMemo(() => {
    const positions: { x: number; z: number; y: number; h: number }[] = [];
    // Place trees near road tiles
    const roadTiles: [number, number][] = [
      [-1, 0], [1, 0], [2, -1], [-2, 0], [3, 0], [1, 2],
    ];
    roadTiles.forEach(([q, r], i) => {
      const [x, z] = hexToWorldRaw(q, r);
      const elev = (tileElevations.get(`${q},${r}`) ?? 1.5) * HEX_HEIGHT_UNIT;
      const offsetAngle = seededRandom(q, r, 7000 + i) * Math.PI * 2;
      const offsetDist = 0.4 + seededRandom(q, r, 7001 + i) * 0.2;
      positions.push({
        x: x + Math.cos(offsetAngle) * offsetDist,
        z: z + Math.sin(offsetAngle) * offsetDist,
        y: ISLAND_BASE_Y + elev,
        h: 0.35 + seededRandom(q, r, 7002 + i) * 0.3,
      });
    });
    return positions;
  }, [tileElevations]);

  return (
    <group>
      {treePositions.map((t, i) => (
        <Tree key={i} position={[t.x, t.y, t.z]} height={t.h} />
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Hex Terrain Tile (simplified version for the mock island)
// ---------------------------------------------------------------------------

function MockHexTile({ tile }: { tile: MockTile }) {
  const [wx, wy, wz] = hexToWorldOffset(tile.q, tile.r);
  const height = tile.elevation * HEX_HEIGHT_UNIT;
  const hexRadius = HEX_SIZE * (0.97 + seededRandom(tile.q, tile.r, 8000) * 0.06);
  const topRadius = hexRadius * 0.97;
  const edgeDropoff = tile.isEdge ? seededRandom(tile.q, tile.r, 8001) * 0.1 : 0;
  const finalHeight = Math.max(0.15, height - edgeDropoff);

  // Terrain-based surface color
  let baseColor: string;
  switch (tile.terrain) {
    case "grass": {
      const shift = Math.floor(seededRandom(tile.q, tile.r, 9000) * 30) - 15;
      baseColor = `rgb(74, ${180 + shift}, 100)`;
      break;
    }
    case "forest": {
      const shift = Math.floor(seededRandom(tile.q, tile.r, 9001) * 20) - 10;
      baseColor = `rgb(22, ${101 + shift}, 52)`;
      break;
    }
    case "rock": {
      const shift = Math.floor(seededRandom(tile.q, tile.r, 9002) * 20) - 10;
      const b = 113 + shift;
      baseColor = `rgb(${b + 5}, ${b}, ${b - 5})`;
      break;
    }
    default:
      baseColor = "#888";
  }

  // Side/cliff color darker
  let sideColor: string;
  switch (tile.terrain) {
    case "grass":
      sideColor = `rgb(55, ${120 + Math.floor(seededRandom(tile.q, tile.r, 9010) * 20)}, 60)`;
      break;
    case "forest":
      sideColor = `rgb(16, ${70 + Math.floor(seededRandom(tile.q, tile.r, 9011) * 15)}, 35)`;
      break;
    case "rock": {
      const b2 = 80 + Math.floor(seededRandom(tile.q, tile.r, 9012) * 20);
      sideColor = `rgb(${b2}, ${b2 - 5}, ${b2 - 10})`;
      break;
    }
    default:
      sideColor = "#666";
  }

  // The territory ring color (owned tile tint on edge)
  const displayColor = tile.ownerColor;

  // Underside params
  const undersideDepth = tile.isEdge ? 0.4 : 0.8;
  const coneHeight = undersideDepth + tile.elevation * 0.2;
  const undersideTopRadius = hexRadius * (tile.isEdge ? 0.85 : 0.9);
  const undersideBottomRadius = tile.isEdge ? 0.05 : 0.2;

  const surfaceY = finalHeight;

  return (
    <group position={[wx, wy, wz]} rotation={[0, (seededRandom(tile.q, tile.r, 5000) - 0.5) * 0.05, 0]}>
      {/* Top surface hex */}
      <mesh position={[0, finalHeight / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[topRadius, hexRadius, finalHeight, 6]} />
        <meshStandardMaterial color={baseColor} roughness={0.8} flatShading />
      </mesh>

      {/* Cliff/side extension */}
      <mesh position={[0, -0.15, 0]} castShadow>
        <cylinderGeometry args={[hexRadius * 0.98, hexRadius * 0.92, 0.3, 6]} />
        <meshStandardMaterial color={sideColor} roughness={0.95} flatShading />
      </mesh>

      {/* Territory color ring — thin cylinder around the top edge */}
      <mesh position={[0, finalHeight + 0.005, 0]}>
        <cylinderGeometry args={[topRadius * 0.95, topRadius * 0.95, 0.01, 6]} />
        <meshStandardMaterial color={displayColor} roughness={0.7} transparent opacity={0.35} flatShading />
      </mesh>

      {/* Island underside */}
      <mesh position={[0, -coneHeight / 2 - 0.15, 0]} castShadow>
        <cylinderGeometry args={[undersideBottomRadius, undersideTopRadius, coneHeight, 6]} />
        <meshStandardMaterial color="#3d2b1a" roughness={1} flatShading />
      </mesh>
      <mesh position={[0, -0.2, 0]}>
        <cylinderGeometry args={[hexRadius * 0.92, hexRadius * 0.95, 0.1, 6]} />
        <meshStandardMaterial color="#5c4033" roughness={0.95} flatShading />
      </mesh>

      {/* District-specific structures */}
      {tile.district === "residential" && <ResidentialBuildings surfaceY={surfaceY} q={tile.q} r={tile.r} />}
      {tile.district === "commercial" && <CommercialBuildings surfaceY={surfaceY} q={tile.q} r={tile.r} />}
      {tile.district === "industrial" && <IndustrialBuildings surfaceY={surfaceY} q={tile.q} r={tile.r} />}
      {tile.district === "civic" && <CivicBuildings surfaceY={surfaceY} q={tile.q} r={tile.r} />}
      {tile.district === "farm" && <FarmBuildings surfaceY={surfaceY} q={tile.q} r={tile.r} />}
      {tile.district === "park" && <ParkArea surfaceY={surfaceY} q={tile.q} r={tile.r} />}
      {tile.district === "port" && <PortDock surfaceY={surfaceY} />}
      {/* Railway tiles get grass decoration only */}
      {tile.district === "railway" && (
        <group position={[0, surfaceY, 0]}>
          {Array.from({ length: 2 }).map((_, i) => {
            const angle = seededRandom(tile.q, tile.r, 8100 + i) * Math.PI * 2;
            const dist = 0.2 + seededRandom(tile.q, tile.r, 8101 + i) * 0.3;
            const h = 0.08 + seededRandom(tile.q, tile.r, 8102 + i) * 0.06;
            return (
              <mesh key={i} position={[Math.cos(angle) * dist, h / 2, Math.sin(angle) * dist]}>
                <coneGeometry args={[0.04, h, 4]} />
                <meshStandardMaterial color={`rgb(60, ${170 + Math.floor(seededRandom(tile.q, tile.r, 8103 + i) * 30)}, 80)`} flatShading />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export function MockDevelopedIsland() {
  const tiles = useMemo(() => buildTileMap(), []);

  const tileElevations = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of tiles) {
      map.set(`${t.q},${t.r}`, t.elevation);
    }
    return map;
  }, [tiles]);

  return (
    <group>
      {/* Hex terrain tiles with structures */}
      {tiles.map((tile) => (
        <MockHexTile key={`${tile.q},${tile.r}`} tile={tile} />
      ))}

      {/* Road network */}
      <RoadNetwork tileElevations={tileElevations} />

      {/* Railway tracks */}
      <Railway tileElevations={tileElevations} />

      {/* Animated train */}
      <Train tileElevations={tileElevations} />

      {/* Animated traffic */}
      <Traffic tileElevations={tileElevations} />

      {/* Roadside trees */}
      <RoadsideTrees tileElevations={tileElevations} />
    </group>
  );
}
