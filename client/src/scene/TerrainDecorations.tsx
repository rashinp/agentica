import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import type { Mesh } from "three";
import type { ResourceType } from "@agentica/shared";

// ---------------------------------------------------------------------------
// Seeded pseudo-random — deterministic per tile coordinate + index
// ---------------------------------------------------------------------------

function seededRandom(q: number, r: number, index: number): number {
  const seed = q * 73856093 + r * 19349663 + index * 83492791;
  const x = Math.sin(seed) * 43758.5453;
  return x - Math.floor(x);
}

// ---------------------------------------------------------------------------
// Grass Decoration — small tufts + occasional wildflowers
// ---------------------------------------------------------------------------

interface TerrainDecorationProps {
  q: number;
  r: number;
  surfaceY: number; // top of the hex cylinder
}

export function GrassDecoration({ q, r, surfaceY }: TerrainDecorationProps) {
  const elements = useMemo(() => {
    const tufts: { x: number; z: number; h: number; color: string }[] = [];
    const tuftsCount = 3 + Math.floor(seededRandom(q, r, 0) * 3); // 3-5

    for (let i = 0; i < tuftsCount; i++) {
      const angle = seededRandom(q, r, i * 3 + 1) * Math.PI * 2;
      const dist = 0.15 + seededRandom(q, r, i * 3 + 2) * 0.55;
      const h = 0.1 + seededRandom(q, r, i * 3 + 3) * 0.1;
      // Slight hue variation
      const greenShift = Math.floor(seededRandom(q, r, i * 3 + 4) * 40);
      const g = 160 + greenShift;
      const color = `rgb(60, ${g}, 80)`;
      tufts.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        h,
        color,
      });
    }

    const flowers: { x: number; z: number; color: string }[] = [];
    const flowerCount = Math.floor(seededRandom(q, r, 100) * 2.5); // 0-2
    const flowerColors = ["#fbbf24", "#f0f0f0", "#e8b960"];
    for (let i = 0; i < flowerCount; i++) {
      const angle = seededRandom(q, r, 200 + i * 2) * Math.PI * 2;
      const dist = 0.2 + seededRandom(q, r, 201 + i * 2) * 0.5;
      flowers.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        color: flowerColors[i % flowerColors.length],
      });
    }

    return { tufts, flowers };
  }, [q, r]);

  return (
    <group position={[0, surfaceY, 0]}>
      {elements.tufts.map((t, i) => (
        <mesh key={`t${i}`} position={[t.x, t.h / 2, t.z]}>
          <coneGeometry args={[0.04, t.h, 4]} />
          <meshStandardMaterial color={t.color} flatShading />
        </mesh>
      ))}
      {elements.flowers.map((f, i) => (
        <group key={`f${i}`} position={[f.x, 0.08, f.z]}>
          <mesh position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.08, 4]} />
            <meshStandardMaterial color="#4a7c10" flatShading />
          </mesh>
          <mesh position={[0, 0.1, 0]}>
            <sphereGeometry args={[0.03, 5, 5]} />
            <meshStandardMaterial color={f.color} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Forest Decoration — low-poly trees
// ---------------------------------------------------------------------------

export function ForestDecoration({ q, r, surfaceY }: TerrainDecorationProps) {
  const trees = useMemo(() => {
    const count = 2 + Math.floor(seededRandom(q, r, 500) * 3); // 2-4
    const result: {
      x: number;
      z: number;
      height: number;
      trunkH: number;
      foliageLayers: number;
    }[] = [];

    for (let i = 0; i < count; i++) {
      const angle = seededRandom(q, r, 510 + i * 4) * Math.PI * 2;
      const dist = 0.1 + seededRandom(q, r, 511 + i * 4) * 0.5;
      const height = 0.4 + seededRandom(q, r, 512 + i * 4) * 0.4;
      const layers = 2 + Math.floor(seededRandom(q, r, 513 + i * 4) * 2); // 2-3
      result.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        height,
        trunkH: height * 0.4,
        foliageLayers: layers,
      });
    }
    return result;
  }, [q, r]);

  return (
    <group position={[0, surfaceY, 0]}>
      {trees.map((tree, i) => (
        <group key={i} position={[tree.x, 0, tree.z]}>
          {/* trunk */}
          <mesh position={[0, tree.trunkH / 2, 0]}>
            <cylinderGeometry args={[0.03, 0.04, tree.trunkH, 5]} />
            <meshStandardMaterial color="#5c3a1e" flatShading />
          </mesh>
          {/* foliage layers */}
          {Array.from({ length: tree.foliageLayers }).map((_, li) => {
            const layerY =
              tree.trunkH + li * (tree.height * 0.25);
            const radius = 0.18 - li * 0.04;
            const coneH = tree.height * 0.35;
            const shade = 20 + li * 15;
            return (
              <mesh key={li} position={[0, layerY, 0]}>
                <coneGeometry args={[radius, coneH, 6]} />
                <meshStandardMaterial
                  color={`rgb(${shade}, ${100 + shade}, ${shade})`}
                  flatShading
                />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Rock Decoration — boulders + occasional crystal
// ---------------------------------------------------------------------------

export function RockDecoration({ q, r, surfaceY }: TerrainDecorationProps) {
  const elements = useMemo(() => {
    const boulders: {
      x: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      color: string;
    }[] = [];
    const count = 2 + Math.floor(seededRandom(q, r, 700) * 2); // 2-3

    for (let i = 0; i < count; i++) {
      const angle = seededRandom(q, r, 710 + i * 5) * Math.PI * 2;
      const dist = 0.15 + seededRandom(q, r, 711 + i * 5) * 0.45;
      const baseScale = 0.08 + seededRandom(q, r, 712 + i * 5) * 0.1;
      const grey = 90 + Math.floor(seededRandom(q, r, 713 + i * 5) * 60);
      boulders.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        sx: baseScale * (0.8 + seededRandom(q, r, 714 + i * 5) * 0.6),
        sy: baseScale * (0.7 + seededRandom(q, r, 715 + i * 5) * 0.4),
        sz: baseScale * (0.8 + seededRandom(q, r, 716 + i * 5) * 0.6),
        color: `rgb(${grey}, ${grey - 5}, ${grey - 10})`,
      });
    }

    const hasCrystal = seededRandom(q, r, 800) > 0.55;
    let crystal: { x: number; z: number; color: string } | null = null;
    if (hasCrystal) {
      const cAngle = seededRandom(q, r, 810) * Math.PI * 2;
      const cDist = 0.2 + seededRandom(q, r, 811) * 0.35;
      const isQuartz = seededRandom(q, r, 812) > 0.5;
      crystal = {
        x: Math.cos(cAngle) * cDist,
        z: Math.sin(cAngle) * cDist,
        color: isQuartz ? "#d1d5db" : "#a8ccd7", // quartz white or pale mineral blue
      };
    }

    return { boulders, crystal };
  }, [q, r]);

  return (
    <group position={[0, surfaceY, 0]}>
      {elements.boulders.map((b, i) => (
        <mesh
          key={i}
          position={[b.x, b.sy * 0.5, b.z]}
          scale={[b.sx, b.sy, b.sz]}
        >
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={b.color} roughness={0.9} flatShading />
        </mesh>
      ))}
      {elements.crystal && (
        <mesh
          position={[elements.crystal.x, 0.08, elements.crystal.z]}
          scale={[0.05, 0.1, 0.05]}
        >
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color={elements.crystal.color}
            emissive={elements.crystal.color}
            emissiveIntensity={0.6}
            roughness={0.2}
            metalness={0.4}
            flatShading
          />
        </mesh>
      )}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Water Tile — transparent, animated, sunken
// ---------------------------------------------------------------------------

interface WaterTileProps {
  surfaceY: number;
  height: number;
  color: string;
  hovered: boolean;
  hexRadius?: number;
}

export function WaterTile({ surfaceY, height, color, hovered, hexRadius = 0.95 }: WaterTileProps) {
  const meshRef = useRef<Mesh>(null);
  const baseY = surfaceY - 0.1; // slightly sunken

  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.position.y =
        baseY + Math.sin(clock.getElapsedTime() * 1.5) * 0.02;
    }
  });

  return (
    <mesh ref={meshRef} position={[0, baseY, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[hexRadius * 0.97, hexRadius, height, 6]} />
      <meshStandardMaterial
        color={hovered ? "#fbbf24" : color}
        transparent
        opacity={0.7}
        metalness={0.3}
        roughness={0.2}
        flatShading
      />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Resource Indicator — themed per resource type
// ---------------------------------------------------------------------------

interface ResourceIndicatorProps {
  type: ResourceType;
  surfaceY: number;
}

export function ResourceIndicator({ type, surfaceY }: ResourceIndicatorProps) {
  switch (type) {
    case "food":
      return <WheatSheaf surfaceY={surfaceY} />;
    case "wood":
      return <LogPile surfaceY={surfaceY} />;
    case "stone":
      return <OreChunk surfaceY={surfaceY} />;
    default:
      return null;
  }
}

function WheatSheaf({ surfaceY }: { surfaceY: number }) {
  const stalks = useMemo(
    () => [
      { rx: 0, rz: -0.12 },
      { rx: 0.1, rz: 0.06 },
      { rx: -0.1, rz: 0.06 },
    ],
    [],
  );

  return (
    <group position={[0, surfaceY, 0]}>
      {stalks.map((s, i) => (
        <group key={i} rotation={[s.rx, 0, s.rz]}>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.2, 4]} />
            <meshStandardMaterial color="#d4a017" flatShading />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <sphereGeometry args={[0.035, 5, 5]} />
            <meshStandardMaterial color="#fbbf24" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function LogPile({ surfaceY }: { surfaceY: number }) {
  return (
    <group position={[0, surfaceY, 0]}>
      {/* bottom two logs */}
      <mesh position={[-0.06, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 0.2, 5]} />
        <meshStandardMaterial color="#6b3e1a" flatShading />
      </mesh>
      <mesh position={[0.06, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 0.2, 5]} />
        <meshStandardMaterial color="#7a4a24" flatShading />
      </mesh>
      {/* top log */}
      <mesh position={[0, 0.11, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 0.2, 5]} />
        <meshStandardMaterial color="#5c3216" flatShading />
      </mesh>
    </group>
  );
}

function OreChunk({ surfaceY }: { surfaceY: number }) {
  return (
    <group position={[0, surfaceY + 0.12, 0]}>
      <mesh scale={[0.12, 0.12, 0.12]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color="#a8a29e"
          metalness={0.4}
          roughness={0.5}
          flatShading
        />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Island Underside — stalactite/cliff below each tile
// ---------------------------------------------------------------------------

interface IslandUndersideProps {
  elevation: number;
  isEdge?: boolean;
  hexRadius?: number;
}

export function IslandUnderside({ elevation, isEdge = false, hexRadius = 1 }: IslandUndersideProps) {
  // Underside extends from below the tile down toward the ocean
  // Edge tiles have shorter, more tapered undersides (natural cliff edge)
  // Inner tiles have deeper undersides for a solid floating mass
  const baseDepth = isEdge ? 0.4 : 0.8;
  const coneHeight = baseDepth + elevation * 0.2;
  const topRadius = hexRadius * (isEdge ? 0.85 : 0.9);
  const bottomRadius = isEdge ? 0.05 : 0.2; // edge tiles taper to a point

  return (
    <group>
      {/* Main cliff body */}
      <mesh position={[0, -coneHeight / 2 - 0.15, 0]} castShadow>
        <cylinderGeometry args={[bottomRadius, topRadius, coneHeight, 6]} />
        <meshStandardMaterial
          color="#3d2b1a"
          roughness={1}
          flatShading
        />
      </mesh>
      {/* Dirt/rock layer transition just below the surface */}
      <mesh position={[0, -0.2, 0]}>
        <cylinderGeometry args={[hexRadius * 0.92, hexRadius * 0.95, 0.1, 6]} />
        <meshStandardMaterial
          color="#5c4033"
          roughness={0.95}
          flatShading
        />
      </mesh>
    </group>
  );
}
