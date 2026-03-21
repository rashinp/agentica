import { useState, useRef, useCallback, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { MapControls } from "@react-three/drei";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { EffectComposer, Bloom, Vignette, N8AO } from "@react-three/postprocessing";
import { useWorld } from "./hooks/useWorld";
import { Island } from "./scene/Island";
import { MockDevelopedIsland } from "./scene/MockDevelopedIsland";
import { SceneLighting } from "./scene/Sky";
import { TopBar } from "./ui/TopBar";
import { TilePopup } from "./ui/TilePopup";
import { Sidebar } from "./ui/Sidebar";
import { NotificationToasts } from "./ui/NotificationToasts";
import { UI } from "./ui/styles";
import { AssetGallery } from "./AssetGallery";
import type { Tile } from "@agentica/shared";

type CameraPreset = "overview" | "closeup" | "top" | "island1" | "island2";

const CAMERA_PRESETS: { id: CameraPreset; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "\u{1F30D}" },
  { id: "closeup", label: "Close Up", icon: "\u{1F50D}" },
  { id: "top", label: "Top Down", icon: "\u{1F53D}" },
  { id: "island1", label: "Island 1", icon: "\u{1F3DD}\u{FE0F}" },
  { id: "island2", label: "Island 2", icon: "\u{1F3DD}\u{FE0F}" },
];

export default function App() {
  const [page, setPage] = useState(window.location.hash === "#gallery" ? "gallery" : "game");

  useEffect(() => {
    const handler = () => setPage(window.location.hash === "#gallery" ? "gallery" : "game");
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);

  if (page === "gallery") return <AssetGallery />;

  return <GameView />;
}

function GameView() {
  const { worldState, connected } = useWorld();
  const [selectedTile, setSelectedTile] = useState<Tile | null>(null);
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

  if (!worldState) {
    return (
      <div style={{
        width: "100vw",
        height: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0f172a",
        color: UI.colors.text,
        fontFamily: UI.font.family,
        fontSize: UI.font.size.xl,
      }}>
        <div style={{ textAlign: "center" }}>
          <div style={{
            fontSize: 40,
            marginBottom: 16,
            animation: "pulse 2s infinite",
          }}>
            {"\u{1F30D}"}
          </div>
          <div style={{ fontWeight: 600 }}>Connecting to Agentica...</div>
          <div style={{
            fontSize: UI.font.size.sm,
            color: UI.colors.textMuted,
            marginTop: 8,
          }}>
            Waiting for world state
          </div>
        </div>
        <style>{`
          @keyframes pulse {
            0%, 100% { transform: scale(1); opacity: 1; }
            50% { transform: scale(1.1); opacity: 0.7; }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div style={{ width: "100vw", height: "100vh", position: "relative", overflow: "hidden" }}>
      {/* 3D Canvas -- full screen */}
      <Canvas shadows="soft" camera={{ position: [12, 25, 35], fov: 50 }} style={{ background: "#87CEEB" }}>
        <SceneLighting season={worldState.season?.current} />
        <Island worldState={worldState} onSelectTile={setSelectedTile} />
        <MockDevelopedIsland />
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
          <Bloom
            intensity={0.3}
            luminanceThreshold={0.8}
            luminanceSmoothing={0.025}
            mipmapBlur
            radius={0.6}
          />
          <Vignette offset={0.3} darkness={0.4} />
        </EffectComposer>
      </Canvas>

      {/* TOP BAR -- full width glassmorphism */}
      <TopBar worldState={worldState} connected={connected} />

      {/* CAMERA BUTTONS -- top center, below top bar */}
      <div style={{
        position: "absolute",
        top: 52,
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        gap: 4,
        zIndex: 50,
      }}>
        {CAMERA_PRESETS.map(({ id, label, icon }) => (
          <button
            key={id}
            onClick={() => setCameraPreset(id)}
            style={{
              ...UI.glassLight,
              padding: "4px 10px",
              cursor: "pointer",
              fontFamily: UI.font.family,
              fontSize: UI.font.size.xs,
              color: UI.colors.text,
              display: "flex",
              alignItems: "center",
              gap: 4,
              border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 16,
              transition: "all 0.15s ease",
            }}
            onMouseEnter={e => {
              (e.target as HTMLElement).style.background = "rgba(255,255,255,0.12)";
            }}
            onMouseLeave={e => {
              (e.target as HTMLElement).style.background = "rgba(30, 41, 59, 0.5)";
            }}
          >
            <span style={{ fontSize: 11 }}>{icon}</span>
            {label}
          </button>
        ))}
      </div>

      {/* Controls help -- bottom left, subtle */}
      <div style={{
        position: "absolute",
        bottom: 8,
        left: 16,
        color: UI.colors.textMuted,
        fontFamily: UI.font.family,
        fontSize: 9,
        opacity: 0.5,
        letterSpacing: "0.3px",
      }}>
        Left drag: Pan &middot; Right drag: Rotate &middot; Scroll: Zoom
      </div>

      {/* TILE INFO POPUP -- bottom center bar */}
      <TilePopup tile={selectedTile} worldState={worldState} />

      {/* SIDEBAR -- right side, collapsible */}
      <Sidebar worldState={worldState} />

      {/* NOTIFICATION TOASTS -- bottom left */}
      <NotificationToasts worldState={worldState} />
    </div>
  );
}
