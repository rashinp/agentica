import type { WorldState } from "@agentica/shared";
import { UI } from "./styles";

interface HistoryPanelProps {
  worldState: WorldState;
}

const EVENT_CONFIG: Record<string, { color: string; icon: string }> = {
  war_declared: { color: "#ef4444", icon: "\u{2694}\u{FE0F}" },
  nation_founded: { color: "#34d399", icon: "\u{1F3F3}\u{FE0F}" },
  tile_captured: { color: "#f97316", icon: "\u{1F6A9}" },
  disaster: { color: "#fbbf24", icon: "\u{1F30B}" },
  treaty_signed: { color: "#60a5fa", icon: "\u{1F91D}" },
  agent_registered: { color: "#a78bfa", icon: "\u{1F464}" },
  rebellion: { color: "#f43f5e", icon: "\u{1F525}" },
};

export function HistoryPanel({ worldState }: HistoryPanelProps) {
  const events = worldState.history?.slice(-20).reverse() || [];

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
      {events.length === 0 && (
        <div style={{ color: UI.colors.textMuted, fontSize: UI.font.size.xs, padding: "8px 0" }}>
          No events yet. History is being written.
        </div>
      )}

      {/* Timeline */}
      <div style={{ position: "relative", paddingLeft: 20 }}>
        {/* Timeline line */}
        {events.length > 0 && (
          <div style={{
            position: "absolute",
            left: 7,
            top: 4,
            bottom: 4,
            width: 2,
            background: "rgba(255,255,255,0.06)",
            borderRadius: 1,
          }} />
        )}

        {events.map(event => {
          const cfg = EVENT_CONFIG[event.type] || { color: UI.colors.textMuted, icon: "\u{1F4CC}" };
          return (
            <div key={event.id} style={{
              position: "relative",
              marginBottom: 8,
              paddingLeft: 12,
            }}>
              {/* Timeline dot */}
              <div style={{
                position: "absolute",
                left: -16,
                top: 4,
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: `${cfg.color}30`,
                border: `2px solid ${cfg.color}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }} />

              <div style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 6,
              }}>
                <span style={{ fontSize: 12, flexShrink: 0, marginTop: -1 }}>{cfg.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    color: cfg.color,
                    fontSize: UI.font.size.xs,
                    lineHeight: 1.4,
                  }}>
                    {event.description}
                  </div>
                  <div style={{
                    fontFamily: UI.font.mono,
                    fontSize: 9,
                    color: UI.colors.textMuted,
                    marginTop: 1,
                  }}>
                    Tick {event.tick}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Ruins */}
      {worldState.ruins && worldState.ruins.length > 0 && (
        <div style={{ marginTop: 12, paddingTop: 8, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <div style={{
            fontSize: UI.font.size.xs,
            color: UI.colors.textMuted,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.5px",
            marginBottom: 6,
          }}>
            Ruins ({worldState.ruins.length})
          </div>
          {worldState.ruins.slice(0, 5).map((ruin, i) => (
            <div key={i} style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 9,
              color: UI.colors.textMuted,
              marginBottom: 3,
            }}>
              <span>{"\u{1F3DA}\u{FE0F}"}</span>
              <span>{ruin.originalStructure}</span>
              <span style={{ fontFamily: UI.font.mono }}>({ruin.tileCoord.q},{ruin.tileCoord.r})</span>
              <span style={{ marginLeft: "auto", fontFamily: UI.font.mono }}>T{ruin.destroyedTick}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
