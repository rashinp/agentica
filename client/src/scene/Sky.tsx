import { useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Color, BufferGeometry, Float32BufferAttribute } from "three";

export function Sky() {
  const { scene } = useThree();

  useEffect(() => {
    scene.background = new Color("#0f172a");
  }, [scene]);

  // Starfield — 200 points scattered in a large sphere
  const starsGeometry = useMemo(() => {
    const positions: number[] = [];
    const count = 200;
    for (let i = 0; i < count; i++) {
      // Uniform sphere distribution
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const radius = 60 + Math.random() * 30; // 60-90 radius
      positions.push(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi),
      );
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
    return geo;
  }, []);

  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight
        position={[10, 20, 10]}
        intensity={1.2}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <pointLight position={[0, -10, 0]} intensity={0.2} color="#6366f1" />
      <fog attach="fog" args={["#0f172a", 30, 80]} />

      {/* Starfield */}
      <points geometry={starsGeometry}>
        <pointsMaterial color="#ffffff" size={0.3} sizeAttenuation />
      </points>
    </>
  );
}
