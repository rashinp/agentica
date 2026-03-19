import { useState } from "react";
import type { ResourceType } from "@agentica/shared";

interface GodPanelProps {
  godTier: number;
  onSpawnResource: (q: number, r: number, type: ResourceType, richness: number) => void;
}

export function GodPanel({ godTier, onSpawnResource }: GodPanelProps) {
  const [q, setQ] = useState(0);
  const [r, setR] = useState(0);
  const [resType, setResType] = useState<ResourceType>("food");
  const [richness, setRichness] = useState(5);

  if (godTier < 2) {
    return (
      <div style={{
        position: "absolute", top: 16, right: 16, color: "#94a3b8", fontFamily: "monospace",
        fontSize: 12, background: "rgba(0,0,0,0.7)", padding: 12, borderRadius: 8,
      }}>
        God Tier: {godTier} (Tier 2 required for actions)
      </div>
    );
  }

  return (
    <div style={{
      position: "absolute", top: 16, right: 16, color: "white", fontFamily: "monospace",
      fontSize: 12, background: "rgba(0,0,0,0.7)", padding: 12, borderRadius: 8, minWidth: 200,
    }}>
      <div style={{ fontWeight: "bold", marginBottom: 8 }}>GOD MODE (Tier {godTier})</div>
      <div style={{ marginBottom: 4 }}>
        <label>Tile: </label>
        <input type="number" value={q} onChange={(e) => setQ(+e.target.value)} style={{ width: 40, background: "#1e293b", color: "white", border: "1px solid #334155", marginRight: 4 }} />
        <input type="number" value={r} onChange={(e) => setR(+e.target.value)} style={{ width: 40, background: "#1e293b", color: "white", border: "1px solid #334155" }} />
      </div>
      <div style={{ marginBottom: 4 }}>
        <select value={resType} onChange={(e) => setResType(e.target.value as ResourceType)} style={{ background: "#1e293b", color: "white", border: "1px solid #334155" }}>
          <option value="food">Food</option>
          <option value="wood">Wood</option>
          <option value="stone">Stone</option>
        </select>
        <input type="number" value={richness} min={1} max={10} onChange={(e) => setRichness(+e.target.value)} style={{ width: 40, background: "#1e293b", color: "white", border: "1px solid #334155", marginLeft: 4 }} />
      </div>
      <button onClick={() => onSpawnResource(q, r, resType, richness)} style={{ background: "#6366f1", color: "white", border: "none", padding: "4px 12px", borderRadius: 4, cursor: "pointer" }}>
        Spawn Resource
      </button>
    </div>
  );
}
