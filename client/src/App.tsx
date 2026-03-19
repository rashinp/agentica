import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { useWorld } from "./hooks/useWorld";
import { Island } from "./scene/Island";
import { MockDevelopedIsland } from "./scene/MockDevelopedIsland";
import { Sky } from "./scene/Sky";
import { HUD } from "./ui/HUD";
import { TileInfo } from "./ui/TileInfo";
import { GodPanel } from "./ui/GodPanel";
import { Messages } from "./ui/Messages";
import { Leaderboard } from "./ui/Leaderboard";
import type { Tile, ResourceType } from "@agentica/shared";

export default function App() {
  const { worldState, connected } = useWorld();
  const [selectedTile, setSelectedTile] = useState<Tile | null>(null);

  const handleSpawnResource = (q: number, r: number, type: ResourceType, richness: number) => {
    console.log("God spawn:", { q, r, type, richness });
  };

  if (!worldState) {
    return (
      <div style={{
        width: "100vw", height: "100vh", display: "flex", alignItems: "center",
        justifyContent: "center", background: "#0f172a", color: "white",
        fontFamily: "monospace", fontSize: 20,
      }}>
        Connecting to Agentica...
      </div>
    );
  }

  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <Canvas shadows camera={{ position: [0, 20, 20], fov: 50 }} style={{ background: "#0f172a" }}>
        <Sky />
        <Island worldState={worldState} onSelectTile={setSelectedTile} />
        <MockDevelopedIsland />
        <OrbitControls target={[0, 0, 0]} minDistance={5} maxDistance={50} maxPolarAngle={Math.PI / 2.2} />
      </Canvas>
      <HUD worldState={worldState} connected={connected} />
      <TileInfo tile={selectedTile} worldState={worldState} />
      <GodPanel godTier={0} onSpawnResource={handleSpawnResource} />
      <Messages worldState={worldState} />
      <Leaderboard worldState={worldState} />
    </div>
  );
}
