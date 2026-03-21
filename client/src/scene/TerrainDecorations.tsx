import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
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
// Grass Decoration — lush tufts, wildflowers, small rocks
// ---------------------------------------------------------------------------

interface TerrainDecorationProps {
  q: number;
  r: number;
  surfaceY: number; // top of the hex cylinder
}

export function GrassDecoration({ q, r, surfaceY }: TerrainDecorationProps) {
  const elements = useMemo(() => {
    const tufts: { x: number; z: number; h: number; color: string }[] = [];
    const tuftsCount = 8 + Math.floor(seededRandom(q, r, 0) * 5); // 8-12

    for (let i = 0; i < tuftsCount; i++) {
      const angle = seededRandom(q, r, i * 3 + 1) * Math.PI * 2;
      const dist = 0.1 + seededRandom(q, r, i * 3 + 2) * 0.6;
      const h = 0.08 + seededRandom(q, r, i * 3 + 3) * 0.14;
      // Varied warm green/yellow-green hues
      const greenShift = Math.floor(seededRandom(q, r, i * 3 + 4) * 60);
      const rVal = 80 + Math.floor(seededRandom(q, r, i * 3 + 5) * 50);
      const g = 150 + greenShift;
      const bVal = 40 + Math.floor(seededRandom(q, r, i * 3 + 6) * 30);
      const color = `rgb(${rVal}, ${g}, ${bVal})`;
      tufts.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        h,
        color,
      });
    }

    // Wildflowers in clusters — 3-5 flowers, 4 colors
    const flowers: { x: number; z: number; color: string }[] = [];
    const flowerCount = 3 + Math.floor(seededRandom(q, r, 100) * 3); // 3-5
    const flowerColors = ["#fdd835", "#ffffff", "#ab47bc", "#f48fb1"];
    for (let i = 0; i < flowerCount; i++) {
      const angle = seededRandom(q, r, 200 + i * 2) * Math.PI * 2;
      const dist = 0.15 + seededRandom(q, r, 201 + i * 2) * 0.55;
      flowers.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        color: flowerColors[i % flowerColors.length],
      });
    }

    // Small rocks scattered — 1-2 per tile
    const rocks: { x: number; z: number; s: number; color: string }[] = [];
    const rockCount = 1 + Math.floor(seededRandom(q, r, 300) * 2); // 1-2
    for (let i = 0; i < rockCount; i++) {
      const angle = seededRandom(q, r, 310 + i * 3) * Math.PI * 2;
      const dist = 0.2 + seededRandom(q, r, 311 + i * 3) * 0.5;
      const s = 0.025 + seededRandom(q, r, 312 + i * 3) * 0.025;
      const grey = 140 + Math.floor(seededRandom(q, r, 313 + i * 3) * 40);
      rocks.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        s,
        color: `rgb(${grey}, ${grey - 10}, ${grey - 15})`,
      });
    }

    return { tufts, flowers, rocks };
  }, [q, r]);

  return (
    <group position={[0, surfaceY, 0]}>
      {elements.tufts.map((t, i) => (
        <mesh key={`t${i}`} position={[t.x, t.h / 2, t.z]}>
          <coneGeometry args={[0.035, t.h, 4]} />
          <meshStandardMaterial color={t.color} flatShading />
        </mesh>
      ))}
      {elements.flowers.map((f, i) => (
        <Float key={`f${i}`} speed={2 + i * 0.3} floatIntensity={0.06} rotationIntensity={0}>
          <group position={[f.x, 0.06, f.z]}>
            {/* Stem */}
            <mesh position={[0, 0.04, 0]}>
              <cylinderGeometry args={[0.006, 0.006, 0.08, 4]} />
              <meshStandardMaterial color="#689f38" flatShading />
            </mesh>
            {/* Flower head */}
            <mesh position={[0, 0.1, 0]}>
              <sphereGeometry args={[0.025, 5, 5]} />
              <meshStandardMaterial color={f.color} flatShading />
            </mesh>
          </group>
        </Float>
      ))}
      {elements.rocks.map((rock, i) => (
        <mesh key={`r${i}`} position={[rock.x, rock.s * 0.4, rock.z]}>
          <icosahedronGeometry args={[rock.s, 0]} />
          <meshStandardMaterial color={rock.color} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Forest Decoration — round canopy trees, mushrooms, fallen logs
// ---------------------------------------------------------------------------

export function ForestDecoration({ q, r, surfaceY }: TerrainDecorationProps) {
  const elements = useMemo(() => {
    const trees: {
      x: number;
      z: number;
      height: number;
      trunkH: number;
      canopyRadius: number;
      canopyColor: string;
    }[] = [];
    const count = 3 + Math.floor(seededRandom(q, r, 500) * 3); // 3-5
    const canopyColors = ["#43a047", "#66bb6a", "#81c784", "#4caf50", "#388e3c"];

    for (let i = 0; i < count; i++) {
      const angle = seededRandom(q, r, 510 + i * 4) * Math.PI * 2;
      const dist = 0.08 + seededRandom(q, r, 511 + i * 4) * 0.55;
      const height = 0.35 + seededRandom(q, r, 512 + i * 4) * 0.45;
      const canopyIdx = Math.floor(seededRandom(q, r, 513 + i * 4) * canopyColors.length);
      trees.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        height,
        trunkH: height * 0.45,
        canopyRadius: 0.12 + seededRandom(q, r, 514 + i * 4) * 0.1,
        canopyColor: canopyColors[canopyIdx],
      });
    }

    // Small mushrooms at base of trees (2-3)
    const mushrooms: { x: number; z: number; color: string }[] = [];
    const mushroomCount = 2 + Math.floor(seededRandom(q, r, 600) * 2);
    const mushroomColors = ["#d32f2f", "#f5f5f5", "#ff8f00"];
    for (let i = 0; i < mushroomCount; i++) {
      const angle = seededRandom(q, r, 610 + i * 2) * Math.PI * 2;
      const dist = 0.15 + seededRandom(q, r, 611 + i * 2) * 0.5;
      mushrooms.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        color: mushroomColors[i % mushroomColors.length],
      });
    }

    // Fallen log on some tiles
    const hasFallenLog = seededRandom(q, r, 650) > 0.5;
    let fallenLog: { x: number; z: number; rotation: number } | null = null;
    if (hasFallenLog) {
      const angle = seededRandom(q, r, 651) * Math.PI * 2;
      const dist = 0.2 + seededRandom(q, r, 652) * 0.35;
      fallenLog = {
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        rotation: seededRandom(q, r, 653) * Math.PI,
      };
    }

    return { trees, mushrooms, fallenLog };
  }, [q, r]);

  return (
    <group position={[0, surfaceY, 0]}>
      {elements.trees.map((tree, i) => (
        <group key={i} position={[tree.x, 0, tree.z]}>
          {/* Trunk — thicker, visible */}
          <mesh position={[0, tree.trunkH / 2, 0]}>
            <cylinderGeometry args={[0.04, 0.055, tree.trunkH, 5]} />
            <meshStandardMaterial color="#5d4037" flatShading />
          </mesh>
          {/* Round canopy — sphere instead of cone for cartoony look */}
          <mesh position={[0, tree.trunkH + tree.canopyRadius * 0.6, 0]}>
            <sphereGeometry args={[tree.canopyRadius, 6, 5]} />
            <meshStandardMaterial color={tree.canopyColor} flatShading />
          </mesh>
          {/* Secondary smaller canopy sphere for volume */}
          <mesh position={[0.04, tree.trunkH + tree.canopyRadius * 1.1, 0.03]}>
            <sphereGeometry args={[tree.canopyRadius * 0.65, 5, 4]} />
            <meshStandardMaterial color={tree.canopyColor} flatShading />
          </mesh>
        </group>
      ))}
      {/* Mushrooms */}
      {elements.mushrooms.map((m, i) => (
        <group key={`mush-${i}`} position={[m.x, 0, m.z]}>
          {/* Stem */}
          <mesh position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.01, 0.012, 0.03, 4]} />
            <meshStandardMaterial color="#f5f5dc" flatShading />
          </mesh>
          {/* Cap */}
          <mesh position={[0, 0.035, 0]}>
            <sphereGeometry args={[0.02, 5, 4, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={m.color} flatShading />
          </mesh>
        </group>
      ))}
      {/* Fallen log */}
      {elements.fallenLog && (
        <mesh
          position={[elements.fallenLog.x, 0.025, elements.fallenLog.z]}
          rotation={[Math.PI / 2, elements.fallenLog.rotation, 0]}
        >
          <cylinderGeometry args={[0.03, 0.035, 0.2, 5]} />
          <meshStandardMaterial color="#4e342e" flatShading />
        </mesh>
      )}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Rock Decoration — larger boulders, crystals, gravel, moss
// ---------------------------------------------------------------------------

export function RockDecoration({ q, r, surfaceY }: TerrainDecorationProps) {
  const elements = useMemo(() => {
    // Larger, more prominent boulders with warm grey/brown tones
    const boulders: {
      x: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      color: string;
    }[] = [];
    const count = 3 + Math.floor(seededRandom(q, r, 700) * 2); // 3-4

    for (let i = 0; i < count; i++) {
      const angle = seededRandom(q, r, 710 + i * 5) * Math.PI * 2;
      const dist = 0.12 + seededRandom(q, r, 711 + i * 5) * 0.5;
      const baseScale = 0.1 + seededRandom(q, r, 712 + i * 5) * 0.12; // slightly larger
      // Warm grey/brown tones
      const rVal = 110 + Math.floor(seededRandom(q, r, 713 + i * 5) * 50);
      const gVal = 90 + Math.floor(seededRandom(q, r, 714 + i * 5) * 40);
      const bVal = 70 + Math.floor(seededRandom(q, r, 715 + i * 5) * 35);
      boulders.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        sx: baseScale * (0.8 + seededRandom(q, r, 716 + i * 5) * 0.6),
        sy: baseScale * (0.7 + seededRandom(q, r, 717 + i * 5) * 0.4),
        sz: baseScale * (0.8 + seededRandom(q, r, 718 + i * 5) * 0.6),
        color: `rgb(${rVal}, ${gVal}, ${bVal})`,
      });
    }

    // Crystal accents — slightly larger and brighter
    const hasCrystal = seededRandom(q, r, 800) > 0.4; // more common
    let crystal: { x: number; z: number; color: string } | null = null;
    if (hasCrystal) {
      const cAngle = seededRandom(q, r, 810) * Math.PI * 2;
      const cDist = 0.2 + seededRandom(q, r, 811) * 0.35;
      const isQuartz = seededRandom(q, r, 812) > 0.5;
      crystal = {
        x: Math.cos(cAngle) * cDist,
        z: Math.sin(cAngle) * cDist,
        color: isQuartz ? "#e0e0e0" : "#80deea",
      };
    }

    // Gravel/pebble scatter — tiny spheres
    const pebbles: { x: number; z: number; s: number; color: string }[] = [];
    const pebbleCount = 4 + Math.floor(seededRandom(q, r, 850) * 4); // 4-7
    for (let i = 0; i < pebbleCount; i++) {
      const angle = seededRandom(q, r, 860 + i * 2) * Math.PI * 2;
      const dist = 0.1 + seededRandom(q, r, 861 + i * 2) * 0.6;
      const s = 0.012 + seededRandom(q, r, 862 + i * 2) * 0.015;
      const grey = 100 + Math.floor(seededRandom(q, r, 863 + i * 2) * 60);
      pebbles.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        s,
        color: `rgb(${grey + 10}, ${grey}, ${grey - 10})`,
      });
    }

    // Moss patches on rocks — small green areas
    const mosses: { x: number; z: number; s: number }[] = [];
    const mossCount = Math.floor(seededRandom(q, r, 900) * 3); // 0-2
    for (let i = 0; i < mossCount; i++) {
      const angle = seededRandom(q, r, 910 + i * 2) * Math.PI * 2;
      const dist = 0.15 + seededRandom(q, r, 911 + i * 2) * 0.4;
      mosses.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        s: 0.04 + seededRandom(q, r, 912 + i * 2) * 0.04,
      });
    }

    return { boulders, crystal, pebbles, mosses };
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
      {/* Crystal — slightly larger, with sparkles */}
      {elements.crystal && (
        <group position={[elements.crystal.x, 0.1, elements.crystal.z]}>
          <mesh
            scale={[0.06, 0.13, 0.06]}
          >
            <octahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={elements.crystal.color}
              emissive={elements.crystal.color}
              emissiveIntensity={0.7}
              roughness={0.2}
              metalness={0.4}
              flatShading
            />
          </mesh>
          <Sparkles count={5} size={0.8} scale={0.2} speed={0.4} opacity={0.5} color={elements.crystal.color} />
        </group>
      )}
      {/* Pebbles */}
      {elements.pebbles.map((p, i) => (
        <mesh key={`peb-${i}`} position={[p.x, p.s * 0.3, p.z]}>
          <sphereGeometry args={[p.s, 4, 3]} />
          <meshStandardMaterial color={p.color} roughness={0.95} flatShading />
        </mesh>
      ))}
      {/* Moss patches */}
      {elements.mosses.map((m, i) => (
        <mesh key={`moss-${i}`} position={[m.x, 0.005, m.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[m.s, 5]} />
          <meshStandardMaterial color="#558b2f" roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Water Tile — vibrant turquoise, with lily pads and sparkle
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

  // Lily pads — small flat green circles
  const lilyPads = useMemo(() => {
    const pads: { x: number; z: number; s: number; rotation: number }[] = [];
    const count = 2 + Math.floor(Math.random() * 3); // 2-4 (random is ok — only visual)
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.8;
      const dist = 0.2 + Math.random() * 0.45;
      pads.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        s: 0.04 + Math.random() * 0.04,
        rotation: Math.random() * Math.PI * 2,
      });
    }
    return pads;
  }, []);

  return (
    <group>
      <mesh ref={meshRef} position={[0, baseY, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[hexRadius * 0.97, hexRadius, height, 6]} />
        <meshStandardMaterial
          color={hovered ? "#fbbf24" : color}
          transparent
          opacity={0.75}
          metalness={0.2}
          roughness={0.2}
          flatShading
        />
      </mesh>
      {/* Lily pads floating on surface */}
      {lilyPads.map((pad, i) => (
        <Float key={`lily-${i}`} speed={1.5} floatIntensity={0.03} rotationIntensity={0}>
          <mesh
            position={[pad.x, surfaceY + 0.01, pad.z]}
            rotation={[-Math.PI / 2, 0, pad.rotation]}
          >
            <circleGeometry args={[pad.s, 6]} />
            <meshStandardMaterial color="#4caf50" roughness={0.8} flatShading />
          </mesh>
        </Float>
      ))}
      {/* Water sparkles */}
      <Sparkles
        count={8}
        size={0.4}
        scale={[1.5, 0.3, 1.5]}
        position={[0, surfaceY + 0.05, 0]}
        speed={0.3}
        opacity={0.25}
        color="#ffffff"
      />
    </group>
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
// Island Underside — dramatic cliff with layered rock, waterfall, vines
// ---------------------------------------------------------------------------

interface IslandUndersideProps {
  elevation: number;
  isEdge?: boolean;
  hexRadius?: number;
  q?: number;
  r?: number;
}

export function IslandUnderside({ elevation, isEdge = false, hexRadius = 1, q = 0, r = 0 }: IslandUndersideProps) {
  // Underside extends from below the tile down toward the ocean
  const baseDepth = isEdge ? 0.4 : 0.8;
  const coneHeight = baseDepth + elevation * 0.2;
  const topRadius = hexRadius * (isEdge ? 0.85 : 0.9);
  const bottomRadius = isEdge ? 0.05 : 0.2;

  // Determine if this tile gets a waterfall or vines
  const details = useMemo(() => {
    const hasWaterfall = !isEdge && seededRandom(q, r, 4000) > 0.85;
    const vineCount = isEdge ? 0 : Math.floor(seededRandom(q, r, 4010) * 3); // 0-2
    const vines: { x: number; z: number; h: number }[] = [];
    for (let i = 0; i < vineCount; i++) {
      const angle = seededRandom(q, r, 4020 + i * 2) * Math.PI * 2;
      const dist = hexRadius * 0.5 * seededRandom(q, r, 4021 + i * 2);
      vines.push({
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        h: 0.2 + seededRandom(q, r, 4022 + i * 2) * 0.3,
      });
    }
    return { hasWaterfall, vines };
  }, [q, r, isEdge, hexRadius]);

  return (
    <group>
      {/* Main cliff body — dark brown */}
      <mesh position={[0, -coneHeight / 2 - 0.15, 0]} castShadow>
        <cylinderGeometry args={[bottomRadius, topRadius, coneHeight, 6]} />
        <meshStandardMaterial
          color="#3d2b1a"
          roughness={1}
          flatShading
        />
      </mesh>
      {/* Layered rock band — alternating dark/light brown */}
      <mesh position={[0, -0.2, 0]}>
        <cylinderGeometry args={[hexRadius * 0.92, hexRadius * 0.95, 0.1, 6]} />
        <meshStandardMaterial
          color="#5c4033"
          roughness={0.95}
          flatShading
        />
      </mesh>
      {/* Second rock band — lighter */}
      <mesh position={[0, -0.35, 0]}>
        <cylinderGeometry args={[hexRadius * 0.88, hexRadius * 0.92, 0.08, 6]} />
        <meshStandardMaterial
          color="#795548"
          roughness={0.95}
          flatShading
        />
      </mesh>
      {/* Third rock band — darker */}
      <mesh position={[0, -0.48, 0]}>
        <cylinderGeometry args={[hexRadius * 0.82, hexRadius * 0.88, 0.08, 6]} />
        <meshStandardMaterial
          color="#4e342e"
          roughness={0.95}
          flatShading
        />
      </mesh>

      {/* Waterfall detail — thin blue transparent strip */}
      {details.hasWaterfall && (
        <mesh position={[hexRadius * 0.6, -coneHeight / 3, 0]}>
          <boxGeometry args={[0.06, coneHeight * 0.6, 0.02]} />
          <meshStandardMaterial
            color="#4dd0e1"
            transparent
            opacity={0.5}
            roughness={0.2}
            flatShading
          />
        </mesh>
      )}

      {/* Hanging vines — thin green cylinders dangling */}
      {details.vines.map((vine, i) => (
        <mesh key={`vine-${i}`} position={[vine.x, -0.3 - vine.h / 2, vine.z]}>
          <cylinderGeometry args={[0.01, 0.008, vine.h, 4]} />
          <meshStandardMaterial color="#558b2f" roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
}
