import type { WorldState } from "@agentica/shared";

interface EspionagePanelProps {
  worldState: WorldState;
}

export function EspionagePanel({ worldState }: EspionagePanelProps) {
  const messages = worldState.messages || [];
  const agentNames = new Map(worldState.agents.map(a => [a.id, { name: a.name, color: a.color }]));

  // Filter for spy-related messages (spy caught, infiltration, sabotage, etc.)
  const spyMessages = messages.filter(m =>
    /spy|espionage|infiltrat|sabot|steal.*tech|caught.*spy|intel|covert|spy.*caught/i.test(m.content)
  );

  // Show most recent first, limited to 20
  const recent = [...spyMessages].reverse().slice(0, 20);

  return (
    <div style={{
      color: "white", fontFamily: "monospace", fontSize: 11,
      maxHeight: 360, overflowY: "auto",
    }}>
      <div style={{ fontWeight: "bold", marginBottom: 8, color: "#8b5cf6" }}>ESPIONAGE</div>

      {recent.length === 0 ? (
        <div style={{ color: "#64748b", fontSize: 10 }}>No spy activity detected.</div>
      ) : (
        recent.map(msg => {
          const from = agentNames.get(msg.fromAgentId);
          const isCaught = /caught|detected|failed/i.test(msg.content);
          return (
            <div key={msg.id} style={{ marginBottom: 5, padding: "3px 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ display: "flex", gap: 4, fontSize: 9, color: "#94a3b8", marginBottom: 1 }}>
                <span>tick {msg.tick}</span>
                {isCaught && <span style={{ color: "#ef4444" }}>DETECTED</span>}
              </div>
              <div>
                <span style={{ color: from?.color || "#94a3b8" }}>{from?.name || "Unknown"}</span>
                <span style={{ color: "#94a3b8" }}>: </span>
                <span style={{ color: isCaught ? "#fca5a5" : "#d1d5db" }}>{msg.content}</span>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
