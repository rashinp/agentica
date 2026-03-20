import type { WorldState } from "@agentica/shared";
import { UI, happinessEmoji } from "./styles";

interface LeaderboardProps {
  worldState: WorldState;
}

export function Leaderboard({ worldState }: LeaderboardProps) {
  const sorted = [...worldState.agents].sort(
    (a, b) => (b.contributionPoints + b.influencePoints) - (a.contributionPoints + a.influencePoints)
  );

  const maxScore = sorted.length > 0
    ? sorted[0].contributionPoints + sorted[0].influencePoints
    : 1;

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
        Leaderboard
      </div>

      {sorted.map((agent, i) => {
        const totalScore = agent.contributionPoints + agent.influencePoints;
        const scorePct = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
        const hap = agent.happiness ?? 50;
        const initial = agent.name.charAt(0).toUpperCase();

        return (
          <div key={agent.id} style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "5px 6px",
            marginBottom: 2,
            borderRadius: 4,
            background: i === 0 ? "rgba(255,255,255,0.04)" : "transparent",
          }}>
            {/* Rank */}
            <span style={{
              color: UI.colors.textMuted,
              fontSize: UI.font.size.xs,
              fontFamily: UI.font.mono,
              width: 14,
              textAlign: "right",
              flexShrink: 0,
            }}>
              {i + 1}
            </span>

            {/* Colored circle with initial */}
            <div style={{
              width: 22,
              height: 22,
              borderRadius: "50%",
              background: agent.color,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 700,
              fontSize: UI.font.size.xs,
              color: "#fff",
              flexShrink: 0,
              textShadow: "0 1px 2px rgba(0,0,0,0.3)",
            }}>
              {initial}
            </div>

            {/* Name + score info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 4,
              }}>
                <span style={{
                  color: agent.color,
                  fontWeight: 600,
                  fontSize: UI.font.size.sm,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}>
                  {agent.name}
                </span>
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  flexShrink: 0,
                }}>
                  <span style={{ color: UI.colors.success, fontFamily: UI.font.mono, fontSize: UI.font.size.xs }}>
                    CP:{agent.contributionPoints}
                  </span>
                  <span style={{ color: UI.colors.accent, fontFamily: UI.font.mono, fontSize: UI.font.size.xs }}>
                    IP:{agent.influencePoints}
                  </span>
                  <span style={{ fontSize: 12 }} title={`Happiness: ${Math.round(hap)}%`}>
                    {happinessEmoji(hap)}
                  </span>
                  <span style={{
                    fontFamily: UI.font.mono,
                    fontSize: UI.font.size.xs,
                    color: UI.colors.textMuted,
                  }}>
                    {Math.round(hap)}%
                  </span>
                </div>
              </div>

              {/* Score bar + stats */}
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                marginTop: 2,
              }}>
                <div style={{
                  flex: 1,
                  height: 3,
                  borderRadius: 2,
                  background: "rgba(255,255,255,0.06)",
                  overflow: "hidden",
                }}>
                  <div style={{
                    width: `${scorePct}%`,
                    height: "100%",
                    background: `linear-gradient(to right, ${agent.color}cc, ${agent.color}66)`,
                    borderRadius: 2,
                    transition: "width 0.3s ease",
                  }} />
                </div>
                <span style={{
                  color: UI.colors.textMuted,
                  fontSize: 9,
                  fontFamily: UI.font.mono,
                  flexShrink: 0,
                }}>
                  {agent.tileCount}t {agent.citizenCount}c
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
