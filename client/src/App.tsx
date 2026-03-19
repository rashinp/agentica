import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette, N8AO } from "@react-three/postprocessing";
import { useWorld } from "./hooks/useWorld";
import { Island } from "./scene/Island";
import { MockDevelopedIsland } from "./scene/MockDevelopedIsland";
import { SceneLighting } from "./scene/Sky";
import { HUD } from "./ui/HUD";
import { TileInfo } from "./ui/TileInfo";
import { GodPanel } from "./ui/GodPanel";
import { Messages } from "./ui/Messages";
import { Leaderboard } from "./ui/Leaderboard";
import { MilitaryPanel } from "./ui/MilitaryPanel";
import { TradePanel } from "./ui/TradePanel";
import { DiplomacyPanel } from "./ui/DiplomacyPanel";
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
      <Canvas shadows="soft" camera={{ position: [12, 25, 35], fov: 50 }} style={{ background: "#87CEEB" }}>
        <SceneLighting />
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
        <EffectComposer>
          {/* Subtle ambient occlusion for depth */}
          <N8AO
            aoRadius={0.5}
            intensity={1.5}
            aoSamples={6}
            denoiseSamples={4}
            denoiseRadius={12}
            color="#2d1b00"
            quality="low"
            halfRes
          />
          {/* Subtle bloom for crystal glows and headlamp */}
          <Bloom
            intensity={0.3}
            luminanceThreshold={0.8}
            luminanceSmoothing={0.025}
            mipmapBlur
            radius={0.6}
          />
          {/* Vignette for cinematic framing */}
          <Vignette offset={0.3} darkness={0.4} />
        </EffectComposer>
      </Canvas>
      <HUD worldState={worldState} connected={connected} />
      <TileInfo tile={selectedTile} worldState={worldState} />
      <GodPanel godTier={0} onSpawnResource={handleSpawnResource} />
      <Messages worldState={worldState} />
      <Leaderboard worldState={worldState} />
      <MilitaryPanel worldState={worldState} />
      <TradePanel worldState={worldState} />
      <DiplomacyPanel worldState={worldState} />
    </div>
  );
}
