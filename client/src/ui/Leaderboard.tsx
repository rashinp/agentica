import type { WorldState } from "@agentica/shared";

interface LeaderboardProps {
  worldState: WorldState;
}

function happinessColor(happiness: number): string {
  if (happiness >= 80) return "#4ade80"; // green
  if (happiness >= 50) return "#facc15"; // yellow
  if (happiness >= 30) return "#f97316"; // orange
  return "#ef4444"; // red
}

function happinessLabel(happiness: number): string {
  if (happiness >= 80) return "Happy";
  if (happiness >= 50) return "Content";
  if (happiness >= 30) return "Unhappy";
  if (happiness >= 15) return "Miserable";
  return "Revolt!";
}

export function Leaderboard({ worldState }: LeaderboardProps) {
  const sorted = [...worldState.agents].sort(
    (a, b) => (b.contributionPoints + b.influencePoints) - (a.contributionPoints + a.influencePoints)
  );

  return (
    <div style={{
      position: "absolute", top: 140, left: 16, color: "white", fontFamily: "monospace",
      fontSize: 11, background: "rgba(0,0,0,0.7)", padding: 12, borderRadius: 8, minWidth: 220,
    }}>
      <div style={{ fontWeight: "bold", marginBottom: 6 }}>LEADERBOARD</div>
      {sorted.map((agent, i) => {
        const hap = agent.happiness ?? 50;
        const hapColor = happinessColor(hap);
        return (
          <div key={agent.id} style={{ marginBottom: 4 }}>
            <div>
              <span style={{ color: "#94a3b8" }}>#{i + 1}</span>{" "}
              <span style={{ color: agent.color }}>{agent.name}</span>{" "}
              <span style={{ color: "#4ade80" }}>CP:{agent.contributionPoints}</span>{" "}
              <span style={{ color: "#60a5fa" }}>IP:{agent.influencePoints}</span>
            </div>
            <div style={{ marginLeft: 18, fontSize: 10 }}>
              <span style={{ color: "#94a3b8" }}>({agent.tileCount} tiles, {agent.citizenCount} citizens)</span>{" "}
              <span style={{
                color: hapColor,
                fontWeight: hap < 30 ? "bold" : "normal",
              }}>
                {happinessLabel(hap)} {Math.round(hap)}%
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
