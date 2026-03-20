import { useState, useRef, useCallback } from "react";
import { Canvas } from "@react-three/fiber";
import { MapControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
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
import { TechPanel } from "./ui/TechPanel";
import { EspionagePanel } from "./ui/EspionagePanel";
import { GovernancePanel } from "./ui/GovernancePanel";
import { BankingPanel } from "./ui/BankingPanel";
import { HistoryPanel } from "./ui/HistoryPanel";
import type { Tile, ResourceType } from "@agentica/shared";

type InfoTab = "military" | "trade" | "diplomacy" | "tech" | "espionage" | "governance" | "banking" | "history";

const TAB_CONFIG: { id: InfoTab; label: string; color: string }[] = [
  { id: "military", label: "Military", color: "#ef4444" },
  { id: "trade", label: "Trade", color: "#f59e0b" },
  { id: "diplomacy", label: "Diplomacy", color: "#60a5fa" },
  { id: "tech", label: "Tech", color: "#a78bfa" },
  { id: "espionage", label: "Espionage", color: "#8b5cf6" },
  { id: "governance", label: "Govern", color: "#34d399" },
  { id: "banking", label: "Banking", color: "#fbbf24" },
  { id: "history", label: "History", color: "#94a3b8" },
];

type CameraPreset = "overview" | "closeup" | "top" | "island1" | "island2";

export default function App() {
  const { worldState, connected } = useWorld();
  const [selectedTile, setSelectedTile] = useState<Tile | null>(null);
  const [activeTab, setActiveTab] = useState<InfoTab | null>(null);
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const setCameraPreset = useCallback((preset: CameraPreset) => {
    const controls = controlsRef.current;
    if (!controls) return;

    switch (preset) {
      case "overview":
        controls.object.position.set(12, 30, 40);
        controls.target.set(5, -2, 0);
        break;
      case "closeup":
        controls.object.position.set(0, 8, 10);
        controls.target.set(0, -2, 0);
        break;
      case "top":
        controls.object.position.set(5, 40, 1);
        controls.target.set(5, -2, 0);
        break;
      case "island1":
        controls.object.position.set(0, 15, 18);
        controls.target.set(0, -2, 0);
        break;
      case "island2":
        controls.object.position.set(25, 15, 18);
        controls.target.set(25, -2, 0);
        break;
    }
    controls.update();
  }, []);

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
        <SceneLighting season={worldState.season?.current} />
        <Island worldState={worldState} onSelectTile={setSelectedTile} />
        <MockDevelopedIsland />
        {/* MapControls: left-click drag = pan, right-click drag = rotate, scroll = zoom */}
        <MapControls
          ref={controlsRef}
          target={[5, -2, 0]}
          enableDamping={true}
          dampingFactor={0.15}
          panSpeed={2.0}
          rotateSpeed={0.8}
          zoomSpeed={1.5}
          minDistance={3}
          maxDistance={100}
          maxPolarAngle={Math.PI / 2.1}
          minPolarAngle={0.1}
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
      {/* Camera preset buttons */}
      <div style={{
        position: "absolute", top: 16, left: "50%", transform: "translateX(-50%)",
        display: "flex", gap: 4, fontFamily: "monospace", fontSize: 10, zIndex: 10,
      }}>
        {([
          ["overview", "Overview"],
          ["closeup", "Close Up"],
          ["top", "Top Down"],
          ["island1", "Island 1"],
          ["island2", "Island 2"],
        ] as [CameraPreset, string][]).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setCameraPreset(id)}
            style={{
              background: "rgba(0,0,0,0.6)", color: "#e2e8f0",
              border: "1px solid rgba(255,255,255,0.15)", borderRadius: 4,
              padding: "4px 10px", cursor: "pointer", fontFamily: "monospace", fontSize: 10,
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Controls help */}
      <div style={{
        position: "absolute", bottom: 50, left: 16, color: "#64748b",
        fontFamily: "monospace", fontSize: 9, lineHeight: 1.6,
      }}>
        Left drag: Pan | Right drag: Rotate | Scroll: Zoom
      </div>

      <HUD worldState={worldState} connected={connected} />
      <TileInfo tile={selectedTile} worldState={worldState} />
      <GodPanel godTier={0} onSpawnResource={handleSpawnResource} />
      <Messages worldState={worldState} />
      <Leaderboard worldState={worldState} />

      {/* Tab bar at bottom-center */}
      <div style={{
        position: "absolute", bottom: 12, left: "50%", transform: "translateX(-50%)",
        display: "flex", gap: 2, fontFamily: "monospace", fontSize: 10, zIndex: 10,
      }}>
        {TAB_CONFIG.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(activeTab === tab.id ? null : tab.id)}
            style={{
              background: activeTab === tab.id ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.6)",
              color: activeTab === tab.id ? tab.color : "#94a3b8",
              border: activeTab === tab.id ? `1px solid ${tab.color}` : "1px solid rgba(255,255,255,0.1)",
              borderRadius: 4, padding: "4px 8px", cursor: "pointer",
              fontFamily: "monospace", fontSize: 10, fontWeight: activeTab === tab.id ? "bold" : "normal",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Active panel */}
      {activeTab && (
        <div style={{
          position: "absolute", bottom: 40, left: "50%", transform: "translateX(-50%)",
          background: "rgba(0,0,0,0.75)", padding: 12, borderRadius: 8,
          minWidth: 320, maxWidth: 520, backdropFilter: "blur(4px)",
          border: "1px solid rgba(255,255,255,0.1)",
        }}>
          {activeTab === "military" && <MilitaryPanel worldState={worldState} />}
          {activeTab === "trade" && <TradePanel worldState={worldState} />}
          {activeTab === "diplomacy" && <DiplomacyPanel worldState={worldState} />}
          {activeTab === "tech" && <TechPanel worldState={worldState} />}
          {activeTab === "espionage" && <EspionagePanel worldState={worldState} />}
          {activeTab === "governance" && <GovernancePanel worldState={worldState} />}
          {activeTab === "banking" && <BankingPanel worldState={worldState} />}
          {activeTab === "history" && <HistoryPanel worldState={worldState} />}
        </div>
      )}
    </div>
  );
}
