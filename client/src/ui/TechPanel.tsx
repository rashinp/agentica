import type { WorldState } from "@agentica/shared";

interface TechPanelProps {
  worldState: WorldState;
}

const TECH_TREE = {
  military: [
    { id: "iron_working", name: "Iron Working", tier: 1 },
    { id: "siege_tactics", name: "Siege Tactics", tier: 2 },
    { id: "advanced_weapons", name: "Adv. Weapons", tier: 3 },
  ],
  economic: [
    { id: "currency", name: "Currency", tier: 1 },
    { id: "trade_routes", name: "Trade Routes", tier: 2 },
    { id: "banking", name: "Banking", tier: 3 },
  ],
  civic: [
    { id: "writing", name: "Writing", tier: 1 },
    { id: "law", name: "Law", tier: 2 },
    { id: "diplomacy_tech", name: "Diplomacy", tier: 3 },
  ],
} as const;

const BRANCH_COLORS: Record<string, string> = {
  military: "#ef4444",
  economic: "#f59e0b",
  civic: "#60a5fa",
};

export function TechPanel({ worldState }: TechPanelProps) {
  const agents = worldState.agents || [];
  const activeResearch = worldState.activeResearch || {};

  // Build a set of all researched techs per agent
  const agentTechMap = new Map<string, { name: string; color: string; researched: Set<string> }>();
  for (const agent of agents) {
    agentTechMap.set(agent.id, {
      name: agent.name,
      color: agent.color,
      researched: new Set(agent.researchedTechs || []),
    });
  }

  function getTechStatus(techId: string, agentId: string): { icon: string; color: string; progress?: string } {
    const agentData = agentTechMap.get(agentId);
    if (!agentData) return { icon: "?", color: "#94a3b8" };

    if (agentData.researched.has(techId)) {
      return { icon: "\u2713", color: "#4ade80" };
    }

    const research = activeResearch[agentId];
    if (research && research.techId === techId && !research.completed) {
      const elapsed = worldState.tick - research.startTick;
      const pct = Math.min(100, Math.round((elapsed / research.totalTicks) * 100));
      return { icon: "\u23F3", color: "#fbbf24", progress: `${pct}%` };
    }

    return { icon: "\u25CB", color: "#64748b" };
  }

  return (
    <div style={{
      color: "white", fontFamily: "monospace", fontSize: 11,
      maxHeight: 360, overflowY: "auto",
    }}>
      <div style={{ fontWeight: "bold", marginBottom: 8, color: "#a78bfa" }}>TECHNOLOGY</div>

      {/* Column headers */}
      <div style={{ display: "flex", gap: 12, marginBottom: 6 }}>
        {Object.entries(TECH_TREE).map(([branch, techs]) => (
          <div key={branch} style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: BRANCH_COLORS[branch], fontWeight: "bold", fontSize: 10, marginBottom: 4, textTransform: "uppercase" }}>
              {branch}
            </div>
            {techs.map(tech => (
              <div key={tech.id} style={{ marginBottom: 6, padding: "2px 0" }}>
                <div style={{ color: "#e2e8f0", fontSize: 10, marginBottom: 2 }}>
                  T{tech.tier}: {tech.name}
                </div>
                {agents.map(agent => {
                  const status = getTechStatus(tech.id, agent.id);
                  return (
                    <div key={agent.id} style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 9 }}>
                      <span style={{ color: status.color }}>{status.icon}</span>
                      <span style={{ color: agent.color }}>{agent.name}</span>
                      {status.progress && <span style={{ color: "#fbbf24", fontSize: 8 }}>{status.progress}</span>}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
