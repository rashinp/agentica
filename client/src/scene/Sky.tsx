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

/** Season-specific lighting configurations */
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
    sunPosition: [15, 25, 10],
    keyColor: "#fff7ed",
    keyIntensity: 1.6,
    fillColor: "#bfdbfe",
    fillIntensity: 0.45,
    skyColor: "#87CEEB",
    groundColor: "#2d5a1e",
    ambientIntensity: 0.4,
    fogColor: "#c8e6c9",
    fogNear: 45,
    fogFar: 120,
    turbidity: 6,
    rayleigh: 2,
  },
  summer: {
    sunPosition: [15, 30, 10],
    keyColor: "#fffbeb",
    keyIntensity: 1.8,
    fillColor: "#bfdbfe",
    fillIntensity: 0.35,
    skyColor: "#87CEEB",
    groundColor: "#1e3a5f",
    ambientIntensity: 0.35,
    fogColor: "#b0d4f1",
    fogNear: 50,
    fogFar: 130,
    turbidity: 8,
    rayleigh: 2,
  },
  autumn: {
    sunPosition: [12, 18, 10],
    keyColor: "#fef3c7",
    keyIntensity: 1.4,
    fillColor: "#c4a882",
    fillIntensity: 0.4,
    skyColor: "#d4a574",
    groundColor: "#3a2a1e",
    ambientIntensity: 0.35,
    fogColor: "#dfc9a8",
    fogNear: 35,
    fogFar: 110,
    turbidity: 10,
    rayleigh: 1.5,
  },
  winter: {
    sunPosition: [15, 15, 10],
    keyColor: "#dbeafe",
    keyIntensity: 1.0,
    fillColor: "#94a3b8",
    fillIntensity: 0.5,
    skyColor: "#94a3b8",
    groundColor: "#1e293b",
    ambientIntensity: 0.3,
    fogColor: "#c8d6e5",
    fogNear: 25,
    fogFar: 80,
    turbidity: 12,
    rayleigh: 0.8,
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

      {/* ---- Three-point lighting ---- */}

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

      {/* Fill light — cooler, opposite side, no shadows */}
      <directionalLight
        position={[-12, 15, -8]}
        intensity={cfg.fillIntensity}
        color={cfg.fillColor}
      />

      {/* Hemisphere light — sky/ground ambient */}
      <hemisphereLight args={[cfg.skyColor, cfg.groundColor, cfg.ambientIntensity]} />

      {/* Atmospheric fog — blends into sky */}
      <fog attach="fog" args={[cfg.fogColor, cfg.fogNear, cfg.fogFar]} />

      {/* Ocean */}
      <Ocean />
      <OceanSurface />

      {/* Distant clouds */}
      <Clouds />
    </>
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
      // Subtle color shift to simulate light playing on water
      const t = clock.getElapsedTime();
      const r = 0.12 + Math.sin(t * 0.2) * 0.02;
      const g = 0.38 + Math.sin(t * 0.3) * 0.03;
      const b = 0.65 + Math.sin(t * 0.15) * 0.05;
      meshRef.current.color.setRGB(r, g, b);
    }
  });

  return (
    <meshStandardMaterial
      ref={meshRef}
      color="#1e6091"
      metalness={0.1}
      roughness={0.3}
      transparent
      opacity={0.92}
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
        color="#0c4a6e"
        metalness={0.15}
        roughness={0.25}
        transparent
        opacity={0.6}
      />
    </mesh>
  );
}

function Clouds() {
  const clouds = useMemo(() => {
    const items: { x: number; y: number; z: number; scaleX: number; scaleZ: number; opacity: number }[] = [];
    for (let i = 0; i < 20; i++) {
      const angle = (i / 20) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 30 + Math.random() * 50;
      items.push({
        x: Math.cos(angle) * dist,
        y: 12 + Math.random() * 8,
        z: Math.sin(angle) * dist,
        scaleX: 3 + Math.random() * 6,
        scaleZ: 2 + Math.random() * 3,
        opacity: 0.15 + Math.random() * 0.25,
      });
    }
    return items;
  }, []);

  return (
    <group>
      {clouds.map((c, i) => (
        <mesh key={i} position={[c.x, c.y, c.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[c.scaleX, c.scaleZ]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={c.opacity} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}
