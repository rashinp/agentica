import type { WorldState } from "@agentica/shared";
import { UI } from "./styles";

interface EspionagePanelProps {
  worldState: WorldState;
}

export function EspionagePanel({ worldState }: EspionagePanelProps) {
  const messages = worldState.messages || [];
  const agentNames = new Map(worldState.agents.map(a => [a.id, { name: a.name, color: a.color }]));

  const spyMessages = messages.filter(m =>
    /spy|espionage|infiltrat|sabot|steal.*tech|caught.*spy|intel|covert|spy.*caught/i.test(m.content)
  );

  const recent = [...spyMessages].reverse().slice(0, 20);

  return (
    <div style={{
      color: UI.colors.text,
      fontFamily: UI.font.family,
      fontSize: UI.font.size.sm,
      maxHeight: 320,
      overflowY: "auto",
    }}
    className="ui-scroll"
    >
      {recent.length === 0 ? (
        <div style={{ color: UI.colors.textMuted, fontSize: UI.font.size.xs, padding: "8px 0" }}>
          No spy activity detected. The shadows are quiet.
        </div>
      ) : (
        recent.map(msg => {
          const from = agentNames.get(msg.fromAgentId);
          const isCaught = /caught|detected|failed/i.test(msg.content);
          return (
            <div key={msg.id} style={{
              ...UI.glassLight,
              padding: "6px 10px",
              marginBottom: 4,
              borderLeft: `3px solid ${isCaught ? UI.colors.danger : "#8b5cf6"}`,
            }}>
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                marginBottom: 3,
              }}>
                <span style={{ fontSize: 12 }}>{isCaught ? "\u{1F6A8}" : "\u{1F575}\u{FE0F}"}</span>
                <span style={{
                  color: from?.color || UI.colors.textMuted,
                  fontWeight: 600,
                  fontSize: UI.font.size.xs,
                }}>
                  {from?.name || "Unknown"}
                </span>
                {isCaught && (
                  <span style={{
                    padding: "1px 6px",
                    background: "rgba(239, 68, 68, 0.15)",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    borderRadius: 3,
                    fontSize: 9,
                    fontWeight: 700,
                    color: UI.colors.danger,
                  }}>
                    DETECTED
                  </span>
                )}
                <span style={{
                  marginLeft: "auto",
                  fontFamily: UI.font.mono,
                  fontSize: 9,
                  color: UI.colors.textMuted,
                }}>
                  T{msg.tick}
                </span>
              </div>
              <div style={{
                fontSize: UI.font.size.xs,
                color: isCaught ? "rgba(252, 165, 165, 0.9)" : UI.colors.text,
                opacity: 0.85,
                lineHeight: 1.4,
              }}>
                {msg.content}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
