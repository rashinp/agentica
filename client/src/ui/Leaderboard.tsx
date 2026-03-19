import type { WorldState } from "@agentica/shared";

interface LeaderboardProps {
  worldState: WorldState;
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
      {sorted.map((agent, i) => (
        <div key={agent.id} style={{ marginBottom: 3 }}>
          <span style={{ color: "#94a3b8" }}>#{i + 1}</span>{" "}
          <span style={{ color: agent.color }}>{agent.name}</span>{" "}
          <span style={{ color: "#4ade80" }}>CP:{agent.contributionPoints}</span>{" "}
          <span style={{ color: "#60a5fa" }}>IP:{agent.influencePoints}</span>{" "}
          <span style={{ color: "#94a3b8" }}>({agent.tileCount} tiles, {agent.citizenCount} citizens)</span>
        </div>
      ))}
    </div>
  );
}
