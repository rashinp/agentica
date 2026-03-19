import type { WorldState } from "@agentica/shared";

interface MessagesProps {
  worldState: WorldState;
}

export function Messages({ worldState }: MessagesProps) {
  const recentMessages = worldState.messages.slice(-10);
  if (recentMessages.length === 0) return null;
  const agentNames = new Map(worldState.agents.map((a) => [a.id, { name: a.name, color: a.color }]));

  return (
    <div style={{
      position: "absolute", bottom: 16, right: 16, color: "white", fontFamily: "monospace",
      fontSize: 11, background: "rgba(0,0,0,0.7)", padding: 12, borderRadius: 8,
      maxWidth: 300, maxHeight: 250, overflowY: "auto",
    }}>
      <div style={{ fontWeight: "bold", marginBottom: 6 }}>WORLD MESSAGES</div>
      {recentMessages.map((msg) => {
        const from = agentNames.get(msg.fromAgentId);
        const to = msg.toAgentId ? agentNames.get(msg.toAgentId) : null;
        return (
          <div key={msg.id} style={{ marginBottom: 4 }}>
            <span style={{ color: from?.color ?? "#fff" }}>{from?.name ?? "?"}</span>
            {to ? <span> → <span style={{ color: to.color }}>{to.name}</span></span> : <span style={{ color: "#94a3b8" }}> [broadcast]</span>}
            : {msg.content}
          </div>
        );
      })}
    </div>
  );
}
