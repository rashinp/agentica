import { useThree, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  Mesh,
  MeshStandardMaterial,
} from "three";

export function Sky() {
  const { scene } = useThree();

  useEffect(() => {
    // Sky gradient — light blue horizon
    scene.background = new Color("#87CEEB");
  }, [scene]);

  return (
    <>
      {/* Warm sunlight */}
      <ambientLight intensity={0.5} color="#fef3c7" />
      <directionalLight
        position={[15, 25, 10]}
        intensity={1.4}
        color="#fff7ed"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
      {/* Sky fill light from above */}
      <hemisphereLight args={["#87CEEB", "#1e3a5f", 0.3]} />
      {/* Subtle ocean reflection light from below */}
      <pointLight position={[0, -5, 0]} intensity={0.15} color="#3b82f6" />

      {/* Atmospheric fog — blends into sky */}
      <fog attach="fog" args={["#b0d4f1", 40, 120]} />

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
