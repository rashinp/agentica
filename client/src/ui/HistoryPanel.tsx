import type { WorldState } from "@agentica/shared";

interface HistoryPanelProps {
  worldState: WorldState;
}

const EVENT_COLORS: Record<string, string> = {
  war_declared: "#ef4444",
  nation_founded: "#34d399",
  tile_captured: "#f97316",
  disaster: "#fbbf24",
  treaty_signed: "#60a5fa",
  agent_registered: "#a78bfa",
  rebellion: "#f43f5e",
};

export function HistoryPanel({ worldState }: HistoryPanelProps) {
  const events = worldState.history?.slice(-20).reverse() || [];

  return (
    <div style={{ fontFamily: "monospace", fontSize: 11, color: "#e2e8f0" }}>
      <div style={{ fontWeight: "bold", fontSize: 13, marginBottom: 8, color: "#f1f5f9" }}>
        World History
      </div>
      {events.length === 0 && (
        <div style={{ color: "#64748b" }}>No events yet.</div>
      )}
      <div style={{ maxHeight: 280, overflowY: "auto" }}>
        {events.map(event => (
          <div
            key={event.id}
            style={{
              padding: "4px 0",
              borderBottom: "1px solid rgba(255,255,255,0.06)",
              display: "flex",
              gap: 6,
              alignItems: "flex-start",
            }}
          >
            <span style={{
              color: "#64748b",
              fontSize: 10,
              minWidth: 32,
              flexShrink: 0,
            }}>
              T{event.tick}
            </span>
            <span style={{
              color: EVENT_COLORS[event.type] || "#94a3b8",
            }}>
              {event.description}
            </span>
          </div>
        ))}
      </div>
      {worldState.ruins && worldState.ruins.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <div style={{ fontWeight: "bold", fontSize: 12, color: "#94a3b8", marginBottom: 4 }}>
            Ruins ({worldState.ruins.length})
          </div>
          {worldState.ruins.slice(0, 5).map((ruin, i) => (
            <div key={i} style={{ fontSize: 10, color: "#64748b", padding: "2px 0" }}>
              {ruin.originalStructure} at ({ruin.tileCoord.q},{ruin.tileCoord.r}) - T{ruin.destroyedTick}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
