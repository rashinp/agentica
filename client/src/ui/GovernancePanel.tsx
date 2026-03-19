import type { WorldState } from "@agentica/shared";

interface GovernancePanelProps {
  worldState: WorldState;
}

const BORDER_COLORS: Record<string, string> = {
  open: "#4ade80",
  restricted: "#fbbf24",
  closed: "#ef4444",
};

export function GovernancePanel({ worldState }: GovernancePanelProps) {
  const nations = worldState.nations || [];
  const agentNames = new Map(worldState.agents.map(a => [a.id, { name: a.name, color: a.color }]));

  return (
    <div style={{
      color: "white", fontFamily: "monospace", fontSize: 11,
      maxHeight: 360, overflowY: "auto",
    }}>
      <div style={{ fontWeight: "bold", marginBottom: 8, color: "#34d399" }}>GOVERNANCE</div>

      {nations.length === 0 ? (
        <div style={{ color: "#64748b", fontSize: 10 }}>No nations founded yet.</div>
      ) : (
        nations.map(nation => {
          const leader = agentNames.get(nation.leaderId);
          return (
            <div key={nation.id} style={{
              marginBottom: 10, padding: 6, background: "rgba(255,255,255,0.04)", borderRadius: 4,
            }}>
              <div style={{ fontWeight: "bold", color: "#e2e8f0", marginBottom: 3 }}>
                {nation.name}
              </div>
              <div style={{ fontSize: 10, color: "#94a3b8", marginBottom: 2 }}>
                {nation.description}
              </div>
              <div style={{ fontSize: 10, marginBottom: 3 }}>
                <span style={{ color: "#94a3b8" }}>Leader: </span>
                <span style={{ color: leader?.color || "#e2e8f0" }}>{leader?.name || "Unknown"}</span>
                <span style={{ color: "#94a3b8" }}> | Members: {nation.memberIds.length}</span>
              </div>

              {/* Laws */}
              <div style={{ fontSize: 9, display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span style={{ color: "#94a3b8" }}>
                  Tax: <span style={{ color: "#fbbf24" }}>{nation.laws.taxRate}%</span>
                </span>
                <span style={{ color: "#94a3b8" }}>
                  Tariff: <span style={{ color: "#fbbf24" }}>{nation.laws.tariff}%</span>
                </span>
                <span style={{ color: "#94a3b8" }}>
                  Border: <span style={{ color: BORDER_COLORS[nation.laws.borderPolicy] || "#94a3b8" }}>
                    {nation.laws.borderPolicy}
                  </span>
                </span>
                <span style={{ color: "#94a3b8" }}>
                  Levy: <span style={{ color: "#fbbf24" }}>{nation.laws.militaryLevy}%</span>
                </span>
              </div>

              {/* Pending members */}
              {nation.pendingMemberIds.length > 0 && (
                <div style={{ fontSize: 9, marginTop: 3, color: "#94a3b8" }}>
                  Pending: {nation.pendingMemberIds.map(id => {
                    const a = agentNames.get(id);
                    return <span key={id} style={{ color: a?.color || "#94a3b8", marginRight: 4 }}>{a?.name || id}</span>;
                  })}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
