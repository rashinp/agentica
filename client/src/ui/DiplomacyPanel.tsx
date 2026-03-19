import type { WorldState } from "@agentica/shared";

interface DiplomacyPanelProps {
  worldState: WorldState;
}

const TREATY_LABELS: Record<string, string> = {
  non_aggression: "NAP",
  trade_agreement: "Trade",
  alliance: "Alliance",
  peace: "Peace",
};

export function DiplomacyPanel({ worldState }: DiplomacyPanelProps) {
  const treaties = worldState.treaties || [];
  const activeTreaties = treaties.filter(t => t.active);
  if (activeTreaties.length === 0) return null;

  const agentNames = new Map(worldState.agents.map(a => [a.id, { name: a.name, color: a.color }]));

  return (
    <div style={{
      position: "absolute", bottom: 280, right: 16, color: "white", fontFamily: "monospace",
      fontSize: 11, background: "rgba(0,0,0,0.7)", padding: 12, borderRadius: 8,
      maxWidth: 260, maxHeight: 200, overflowY: "auto",
    }}>
      <div style={{ fontWeight: "bold", marginBottom: 6, color: "#60a5fa" }}>TREATIES</div>
      {activeTreaties.map(t => {
        const a = agentNames.get(t.agentAId);
        const b = agentNames.get(t.agentBId);
        const remaining = (t.startTick + t.duration) - worldState.tick;
        return (
          <div key={t.id} style={{ marginBottom: 3 }}>
            <span style={{ color: "#94a3b8" }}>[{TREATY_LABELS[t.type] || t.type}]</span>{" "}
            <span style={{ color: a?.color }}>{a?.name}</span>
            {" ↔ "}
            <span style={{ color: b?.color }}>{b?.name}</span>
            <span style={{ color: "#94a3b8" }}> ({remaining} ticks)</span>
          </div>
        );
      })}
    </div>
  );
}
