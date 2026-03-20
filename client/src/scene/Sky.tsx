import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Sky, SoftShadows } from "@react-three/drei";
import {
  Mesh,
  MeshStandardMaterial,
} from "three";
import type { Season } from "@agentica/shared";

interface SceneLightingProps {
  season?: Season;
}

/** Season-specific lighting configurations — brighter, warmer, more game-like */
const SEASON_LIGHTING: Record<Season, {
  sunPosition: [number, number, number];
  keyColor: string;
  keyIntensity: number;
  fillColor: string;
  fillIntensity: number;
  skyColor: string;
  groundColor: string;
  ambientIntensity: number;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  turbidity: number;
  rayleigh: number;
}> = {
  spring: {
    sunPosition: [15, 28, 10],
    keyColor: "#fff3e0",
    keyIntensity: 1.8,
    fillColor: "#bbdefb",
    fillIntensity: 0.5,
    skyColor: "#64b5f6",
    groundColor: "#33691e",
    ambientIntensity: 0.5,
    fogColor: "#a5d6a7",
    fogNear: 50,
    fogFar: 130,
    turbidity: 5,
    rayleigh: 2.5,
  },
  summer: {
    sunPosition: [15, 32, 10],
    keyColor: "#fff8e1",
    keyIntensity: 2.0,
    fillColor: "#bbdefb",
    fillIntensity: 0.45,
    skyColor: "#42a5f5",
    groundColor: "#2e7d32",
    ambientIntensity: 0.45,
    fogColor: "#81d4fa",
    fogNear: 55,
    fogFar: 140,
    turbidity: 6,
    rayleigh: 2.5,
  },
  autumn: {
    sunPosition: [12, 20, 10],
    keyColor: "#ffe0b2",
    keyIntensity: 1.6,
    fillColor: "#d7ccc8",
    fillIntensity: 0.45,
    skyColor: "#ffb74d",
    groundColor: "#4e342e",
    ambientIntensity: 0.4,
    fogColor: "#ffe0b2",
    fogNear: 40,
    fogFar: 115,
    turbidity: 8,
    rayleigh: 1.8,
  },
  winter: {
    sunPosition: [15, 16, 10],
    keyColor: "#e3f2fd",
    keyIntensity: 1.2,
    fillColor: "#b0bec5",
    fillIntensity: 0.5,
    skyColor: "#90caf9",
    groundColor: "#37474f",
    ambientIntensity: 0.35,
    fogColor: "#cfd8dc",
    fogNear: 30,
    fogFar: 90,
    turbidity: 10,
    rayleigh: 1.0,
  },
};

export function SceneLighting({ season }: SceneLightingProps) {
  const cfg = SEASON_LIGHTING[season || "summer"];

  return (
    <>
      {/* Procedural sky with sun disc */}
      <Sky
        sunPosition={cfg.sunPosition}
        turbidity={cfg.turbidity}
        rayleigh={cfg.rayleigh}
        mieCoefficient={0.005}
        mieDirectionalG={0.8}
      />

      {/* Soft shadow edges via PCSS */}
      <SoftShadows size={25} samples={10} focus={0} />

      {/* ---- Three-point lighting — warmer golden hour feel ---- */}

      {/* Key light (sun) — warm, casts shadows */}
      <directionalLight
        position={cfg.sunPosition}
        intensity={cfg.keyIntensity}
        color={cfg.keyColor}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-camera-near={0.5}
        shadow-camera-far={80}
        shadow-bias={-0.0001}
        shadow-normalBias={0.02}
      />

      {/* Fill light — warm-cool, opposite side, no shadows */}
      <directionalLight
        position={[-12, 15, -8]}
        intensity={cfg.fillIntensity}
        color={cfg.fillColor}
      />

      {/* Hemisphere light — sky/ground ambient */}
      <hemisphereLight args={[cfg.skyColor, cfg.groundColor, cfg.ambientIntensity]} />

      {/* Atmospheric fog — blends into sky */}
      <fog attach="fog" args={[cfg.fogColor, cfg.fogNear, cfg.fogFar]} />

      {/* Sun glow — emissive sphere in the sky */}
      <SunGlow position={cfg.sunPosition} />

      {/* Ocean */}
      <Ocean />
      <OceanSurface />

      {/* Fluffy clouds */}
      <Clouds />
    </>
  );
}

/** Visible sun glow — emissive sphere */
function SunGlow({ position }: { position: [number, number, number] }) {
  return (
    <mesh position={position}>
      <sphereGeometry args={[2, 8, 6]} />
      <meshBasicMaterial color="#fff9c4" transparent opacity={0.6} depthWrite={false} />
    </mesh>
  );
}

function Ocean() {
  const meshRef = useRef<Mesh>(null);

  // Animate gentle wave motion
  useFrame(({ clock }) => {
    if (meshRef.current) {
      const t = clock.getElapsedTime();
      meshRef.current.position.y = -3 + Math.sin(t * 0.3) * 0.08;
      meshRef.current.rotation.z = Math.sin(t * 0.15) * 0.005;
    }
  });

  return (
    <mesh ref={meshRef} position={[0, -3, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[300, 300, 64, 64]} />
      <OceanMaterial />
    </mesh>
  );
}

function OceanMaterial() {
  const meshRef = useRef<MeshStandardMaterial>(null);

  useFrame(({ clock }) => {
    if (meshRef.current) {
      // Vibrant turquoise color shift — warmer, more saturated
      const t = clock.getElapsedTime();
      const rv = 0.0 + Math.sin(t * 0.2) * 0.02;
      const gv = 0.52 + Math.sin(t * 0.3) * 0.04;
      const bv = 0.58 + Math.sin(t * 0.15) * 0.05;
      meshRef.current.color.setRGB(rv, gv, bv);
    }
  });

  return (
    <meshStandardMaterial
      ref={meshRef}
      color="#00897b"
      metalness={0.08}
      roughness={0.3}
      transparent
      opacity={0.9}
    />
  );
}

// Vertex-animated ocean surface
function OceanSurface() {
  const meshRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (!meshRef.current) return;
    const geo = meshRef.current.geometry;
    const pos = geo.attributes.position;
    const t = clock.getElapsedTime();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const wave1 = Math.sin(x * 0.08 + t * 0.5) * 0.15;
      const wave2 = Math.sin(y * 0.06 + t * 0.3) * 0.1;
      const wave3 = Math.sin((x + y) * 0.05 + t * 0.4) * 0.08;
      pos.setZ(i, wave1 + wave2 + wave3);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });

  return (
    <mesh ref={meshRef} position={[0, -2.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[300, 300, 80, 80]} />
      <meshStandardMaterial
        color="#00838f"
        metalness={0.1}
        roughness={0.25}
        transparent
        opacity={0.55}
      />
    </mesh>
  );
}

function Clouds() {
  const clouds = useMemo(() => {
    const items: {
      x: number;
      y: number;
      z: number;
      puffs: { dx: number; dy: number; dz: number; radius: number }[];
      opacity: number;
    }[] = [];
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 35 + Math.random() * 45;
      // Each cloud is a cluster of 3-5 spheres for a fluffy look
      const puffCount = 3 + Math.floor(Math.random() * 3);
      const puffs: { dx: number; dy: number; dz: number; radius: number }[] = [];
      for (let p = 0; p < puffCount; p++) {
        puffs.push({
          dx: (Math.random() - 0.5) * 4,
          dy: (Math.random() - 0.5) * 1,
          dz: (Math.random() - 0.5) * 2,
          radius: 1.2 + Math.random() * 2,
        });
      }
      items.push({
        x: Math.cos(angle) * dist,
        y: 14 + Math.random() * 8,
        z: Math.sin(angle) * dist,
        puffs,
        opacity: 0.35 + Math.random() * 0.3,
      });
    }
    return items;
  }, []);

  return (
    <group>
      {clouds.map((c, i) => (
        <group key={i} position={[c.x, c.y, c.z]}>
          {c.puffs.map((puff, pi) => (
            <mesh key={pi} position={[puff.dx, puff.dy, puff.dz]}>
              <sphereGeometry args={[puff.radius, 6, 5]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={c.opacity} depthWrite={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
