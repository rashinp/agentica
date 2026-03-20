import { useState } from "react";
import type { WorldState } from "@agentica/shared";
import { UI } from "./styles";

interface MessagesProps {
  worldState: WorldState;
}

export function Messages({ worldState }: MessagesProps) {
  const recentMessages = worldState.messages.slice(-15);
  const agentNames = new Map(worldState.agents.map(a => [a.id, { name: a.name, color: a.color }]));
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (recentMessages.length === 0) {
    return (
      <div style={{
        fontFamily: UI.font.family,
        fontSize: UI.font.size.xs,
        color: UI.colors.textMuted,
        padding: "8px 0",
      }}>
        No messages yet.
      </div>
    );
  }

  return (
    <div style={{
      fontFamily: UI.font.family,
      fontSize: UI.font.size.sm,
      color: UI.colors.text,
    }}>
      <div style={{
        fontSize: UI.font.size.xs,
        color: UI.colors.textMuted,
        fontWeight: 600,
        textTransform: "uppercase",
        letterSpacing: "1px",
        marginBottom: 8,
      }}>
        Messages
      </div>

      <div className="ui-scroll" style={{
        maxHeight: 180,
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        gap: 3,
      }}>
        {recentMessages.map(msg => {
          const from = agentNames.get(msg.fromAgentId);
          const to = msg.toAgentId ? agentNames.get(msg.toAgentId) : null;
          const isBroadcast = !msg.toAgentId;
          const isExpanded = expandedId === msg.id;
          const truncLen = 60;
          const needsTrunc = msg.content.length > truncLen;
          const displayText = isExpanded || !needsTrunc
            ? msg.content
            : msg.content.slice(0, truncLen) + "...";

          return (
            <div
              key={msg.id}
              onClick={() => needsTrunc && setExpandedId(isExpanded ? null : msg.id)}
              style={{
                padding: "4px 6px",
                borderRadius: 4,
                background: "rgba(255,255,255,0.02)",
                cursor: needsTrunc ? "pointer" : "default",
                lineHeight: 1.4,
                borderLeft: `2px solid ${from?.color || "rgba(255,255,255,0.1)"}`,
              }}
            >
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                marginBottom: 1,
              }}>
                {/* Sender */}
                <div style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: from?.color || UI.colors.textMuted,
                  flexShrink: 0,
                }} />
                <span style={{
                  color: from?.color || UI.colors.textMuted,
                  fontWeight: 600,
                  fontSize: UI.font.size.xs,
                }}>
                  {from?.name || "?"}
                </span>

                {isBroadcast ? (
                  <span style={{
                    fontSize: 10,
                    padding: "0 4px",
                    background: "rgba(96, 165, 250, 0.15)",
                    border: "1px solid rgba(96, 165, 250, 0.2)",
                    borderRadius: 3,
                    color: UI.colors.accent,
                    fontWeight: 600,
                  }}>
                    {"\u{1F4E2}"}
                  </span>
                ) : (
                  <>
                    <span style={{ color: UI.colors.textMuted, fontSize: UI.font.size.xs }}>{"\u2192"}</span>
                    <span style={{
                      color: to?.color || UI.colors.textMuted,
                      fontWeight: 600,
                      fontSize: UI.font.size.xs,
                    }}>
                      {to?.name || "?"}
                    </span>
                  </>
                )}

                <span style={{
                  marginLeft: "auto",
                  color: UI.colors.textMuted,
                  fontSize: 9,
                  fontFamily: UI.font.mono,
                }}>
                  T{msg.tick}
                </span>
              </div>

              <div style={{
                fontSize: UI.font.size.xs,
                color: UI.colors.text,
                opacity: 0.8,
                whiteSpace: isExpanded ? "normal" : "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                paddingLeft: 10,
              }}>
                "{displayText}"
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
