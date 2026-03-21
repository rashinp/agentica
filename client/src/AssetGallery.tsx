import { Suspense, useState, useRef, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { CIVILIZATION_AGES, STRUCTURE_DEFS } from "@agentica/shared";
import type { StructureType } from "@agentica/shared";
import { Structure } from "./scene/Structure";

/** Only mounts the Canvas when the element scrolls into view (with 200px preload margin). */
function LazyCanvas({ children }: { children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { rootMargin: "200px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} style={{ height: 220, background: "#1a1a2e", borderRadius: "8px 8px 0 0" }}>
      {visible ? children : null}
    </div>
  );
}

const AGE_COLORS: Record<string, string> = {
  tribal: "#92400e",
  classical: "#1d4ed8",
  medieval: "#7c2d12",
  industrial: "#374151",
  modern: "#0f766e",
};

const AGE_ICONS: Record<string, string> = {
  tribal: "🏕️",
  classical: "🏛️",
  medieval: "⚔️",
  industrial: "🏭",
  modern: "🏙️",
};

function StructurePreview({ type, color = "#b45309" }: { type: string; color?: string }) {
  return (
    <LazyCanvas>
      <Canvas
        camera={{ position: [1.5, 1.2, 1.5], fov: 45, near: 0.01, far: 100 }}
        style={{ height: "100%", width: "100%" }}
        gl={{ antialias: true }}
        frameloop="always"
      >
        <color attach="background" args={["#1a1a2e"]} />
        <ambientLight intensity={1.0} />
        <directionalLight position={[3, 5, 3]} intensity={1.5} />
        <directionalLight position={[-2, 3, -2]} intensity={0.5} />
        <Suspense fallback={
          <mesh>
            <boxGeometry args={[0.3, 0.3, 0.3]} />
            <meshStandardMaterial color="#666" />
          </mesh>
        }>
          <group>
            {/* Ground disc at Y=0 */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
              <circleGeometry args={[1.2, 16]} />
              <meshStandardMaterial color="#5a8c20" roughness={0.9} />
            </mesh>
            {/* Structure offset: hexToWorld(0,0)=[0,-2.2,0], baseY=-2.2+0.4=-1.8
                So shift up by 1.8 to put structure at Y=0 */}
            <group position={[0, 1.8, 0]}>
              <Structure type={type as StructureType} q={0} r={0} elevation={1} color={color} />
            </group>
          </group>
        </Suspense>
        <OrbitControls
          autoRotate
          autoRotateSpeed={2}
          enableZoom={false}
          enablePan={false}
          target={[0, 0.3, 0]}
        />
      </Canvas>
    </LazyCanvas>
  );
}

export function AssetGallery() {
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflowY: "auto",
        overflowX: "hidden",
        background: "#0f172a",
        color: "#e2e8f0",
        fontFamily: "'Inter', -apple-system, system-ui, sans-serif",
        zIndex: 9999,
      }}
    >
      <div style={{ maxWidth: 1400, margin: "0 auto", padding: "40px 24px 80px" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <div>
            <h1 style={{ fontSize: 36, margin: 0, fontWeight: 700 }}>
              🏰 Agentica Asset Gallery
            </h1>
            <p style={{ color: "#94a3b8", margin: "8px 0 0 0", fontSize: 15 }}>
              All {Object.keys(STRUCTURE_DEFS).length} structures organized by civilization age.
              Click and drag to rotate any model.
            </p>
          </div>
          <a
            href="#"
            style={{
              color: "#60a5fa",
              textDecoration: "none",
              fontSize: 14,
              padding: "8px 20px",
              border: "1px solid rgba(96,165,250,0.3)",
              borderRadius: 20,
              background: "rgba(96,165,250,0.1)",
            }}
          >
            ← Back to Game
          </a>
        </div>

        {/* Age sections */}
        {CIVILIZATION_AGES.map((age) => (
          <div key={age.age} style={{ marginTop: 48 }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 20,
              borderBottom: `2px solid ${AGE_COLORS[age.age] || "#334155"}`,
              paddingBottom: 12,
            }}>
              <span style={{ fontSize: 32 }}>{AGE_ICONS[age.age] || "🏗️"}</span>
              <div>
                <h2 style={{ fontSize: 26, margin: 0, fontWeight: 700, color: "#f8fafc" }}>
                  {age.name}
                </h2>
                <span style={{ fontSize: 13, color: "#94a3b8" }}>
                  {age.requirements.minCitizens}+ citizens • {age.requirements.minTechs}+ techs
                  {age.requirements.requiredStructures
                    ? ` • requires: ${age.requirements.requiredStructures.join(", ")}`
                    : ""}
                </span>
              </div>
              <span style={{
                marginLeft: "auto",
                fontSize: 12,
                color: "#64748b",
                background: "rgba(255,255,255,0.05)",
                padding: "4px 12px",
                borderRadius: 12,
              }}>
                {age.unlocks.length} structures
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                gap: 20,
              }}
            >
              {age.unlocks.map((type) => {
                const def = STRUCTURE_DEFS[type as StructureType];
                if (!def) return null;

                return (
                  <div
                    key={type}
                    style={{
                      background: "rgba(30,41,59,0.6)",
                      borderRadius: 12,
                      border: "1px solid rgba(255,255,255,0.08)",
                      overflow: "hidden",
                      transition: "transform 0.2s, border-color 0.2s",
                    }}
                    onMouseEnter={(e) => {
                      (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)";
                      (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.2)";
                    }}
                    onMouseLeave={(e) => {
                      (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
                      (e.currentTarget as HTMLElement).style.borderColor = "rgba(255,255,255,0.08)";
                    }}
                  >
                    <StructurePreview type={type} color={AGE_COLORS[age.age] || "#b45309"} />

                    <div style={{ padding: 16 }}>
                      <h3 style={{ margin: "0 0 6px 0", fontSize: 17, fontWeight: 600, color: "#f8fafc" }}>
                        {type.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                      </h3>
                      <p style={{ fontSize: 13, color: "#94a3b8", margin: "0 0 12px 0", lineHeight: 1.4 }}>
                        {def.description}
                      </p>

                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                        {Object.entries(def.cost || {})
                          .filter(([, a]) => a && a > 0)
                          .map(([r, a]) => (
                            <span
                              key={r}
                              style={{
                                fontSize: 11,
                                color: "#e2e8f0",
                                background: "rgba(255,255,255,0.08)",
                                padding: "3px 8px",
                                borderRadius: 6,
                              }}
                            >
                              {a} {r}
                            </span>
                          ))}
                      </div>

                      <div style={{ fontSize: 11, color: "#64748b", display: "flex", flexWrap: "wrap", gap: 12 }}>
                        <span>📍 {def.buildableTerrain?.join(", ")}</span>
                        {def.citizenCapacity && <span>🏠 {def.citizenCapacity} housing</span>}
                        {def.provides && <span>⚙️ produces {def.provides}</span>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        <div style={{ textAlign: "center", marginTop: 60, color: "#475569", fontSize: 13 }}>
          Agentica — {Object.keys(STRUCTURE_DEFS).length} structures across {CIVILIZATION_AGES.length} ages
        </div>
      </div>
    </div>
  );
}
