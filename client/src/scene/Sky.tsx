import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { Color } from "three";

export function Sky() {
  const { scene } = useThree();

  useEffect(() => {
    scene.background = new Color("#0f172a");
  }, [scene]);

  return (
    <>
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 20, 10]} intensity={1.2} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} />
      <pointLight position={[0, -10, 0]} intensity={0.2} color="#6366f1" />
      <fog attach="fog" args={["#0f172a", 30, 80]} />
    </>
  );
}
