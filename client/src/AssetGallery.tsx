import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { CIVILIZATION_AGES, STRUCTURE_DEFS } from "@agentica/shared";
import type { StructureType } from "@agentica/shared";
import { Structure } from "./scene/Structure";

function StructurePreview({ type, color = "#b45309" }: { type: string; color?: string }) {
  return (
    <Canvas
      camera={{ position: [1.5, 1.5, 1.5], fov: 50 }}
      style={{ height: 200, background: "#1e293b", borderRadius: 8 }}
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 5, 3]} intensity={1} />
      <Structure type={type as StructureType} q={0} r={0} elevation={1} color={color} />
      <OrbitControls autoRotate autoRotateSpeed={2} enableZoom={false} />
    </Canvas>
  );
}

export function AssetGallery() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0f172a",
        color: "#e2e8f0",
        fontFamily: "'Inter', system-ui, sans-serif",
        padding: 40,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <h1 style={{ fontSize: 36, margin: 0 }}>Agentica Asset Gallery</h1>
        <a
          href="#"
          style={{
            color: "#60a5fa",
            textDecoration: "none",
            fontSize: 14,
            padding: "6px 16px",
            border: "1px solid rgba(96,165,250,0.3)",
            borderRadius: 20,
          }}
        >
          Back to Game
        </a>
      </div>
      <p style={{ color: "#94a3b8", marginBottom: 40 }}>
        All structures and their requirements, organized by civilization age.
      </p>

      {CIVILIZATION_AGES.map((age) => (
        <div key={age.age}>
          <h2
            style={{
              fontSize: 24,
              marginTop: 40,
              marginBottom: 16,
              borderBottom: "1px solid #334155",
              paddingBottom: 8,
            }}
          >
            {age.name}
            <span style={{ fontSize: 14, color: "#94a3b8", marginLeft: 12 }}>
              {age.requirements.minCitizens}+ citizens, {age.requirements.minTechs}+ techs
              {age.requirements.requiredStructures
                ? `, requires: ${age.requirements.requiredStructures.join(", ")}`
                : ""}
            </span>
          </h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
              gap: 16,
            }}
          >
            {age.unlocks.map((type) => {
              const def = STRUCTURE_DEFS[type as StructureType];
              return (
                <div
                  key={type}
                  style={{
                    background: "rgba(30,41,59,0.8)",
                    borderRadius: 12,
                    border: "1px solid rgba(255,255,255,0.1)",
                    overflow: "hidden",
                  }}
                >
                  <StructurePreview type={type} />
                  <div style={{ padding: 16 }}>
                    <h3 style={{ margin: "0 0 6px 0", fontSize: 16 }}>
                      {type
                        .replace(/_/g, " ")
                        .replace(/\b\w/g, (c) => c.toUpperCase())}
                    </h3>
                    <p style={{ fontSize: 12, color: "#94a3b8", margin: "0 0 8px 0" }}>
                      {def?.description}
                    </p>
                    <div style={{ fontSize: 11, color: "#64748b", marginTop: 8 }}>
                      Cost:{" "}
                      {Object.entries(def?.cost || {})
                        .filter(([, a]) => a && a > 0)
                        .map(([r, a]) => `${a} ${r}`)
                        .join(", ")}
                    </div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>
                      Terrain: {def?.buildableTerrain?.join(", ")}
                    </div>
                    {def?.citizenCapacity && (
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        Housing: {def.citizenCapacity} citizens
                      </div>
                    )}
                    {def?.provides && (
                      <div style={{ fontSize: 11, color: "#64748b" }}>
                        Produces: {def.provides}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
