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
      <Canvas shadows camera={{ position: [12, 25, 35], fov: 50 }} style={{ background: "#87CEEB" }}>
        <Sky />
        <Island worldState={worldState} onSelectTile={setSelectedTile} />
        <MockDevelopedIsland />
        <OrbitControls
          target={[12, -2, 0]}
          enablePan={true}
          panSpeed={1.5}
          minDistance={3}
          maxDistance={80}
          maxPolarAngle={Math.PI / 2.1}
          screenSpacePanning={true}
        />
      </Canvas>
      <HUD worldState={worldState} connected={connected} />
      <TileInfo tile={selectedTile} worldState={worldState} />
      <GodPanel godTier={0} onSpawnResource={handleSpawnResource} />
      <Messages worldState={worldState} />
      <Leaderboard worldState={worldState} />
    </div>
  );
}
