import type { WorldState } from "@agentica/shared";
import { UI } from "./styles";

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

const BRANCH_CONFIG: Record<string, { color: string; icon: string }> = {
  military: { color: "#ef4444", icon: "\u{2694}\u{FE0F}" },
  economic: { color: "#f59e0b", icon: "\u{1F4B0}" },
  civic: { color: "#60a5fa", icon: "\u{1F3DB}\u{FE0F}" },
};

export function TechPanel({ worldState }: TechPanelProps) {
  const agents = worldState.agents || [];
  const activeResearch = worldState.activeResearch || {};

  const agentTechMap = new Map<string, { name: string; color: string; researched: Set<string> }>();
  for (const agent of agents) {
    agentTechMap.set(agent.id, {
      name: agent.name,
      color: agent.color,
      researched: new Set(agent.researchedTechs || []),
    });
  }

  function getTechStatus(techId: string, agentId: string): { icon: string; color: string; progress?: number } {
    const agentData = agentTechMap.get(agentId);
    if (!agentData) return { icon: "?", color: UI.colors.textMuted };

    if (agentData.researched.has(techId)) {
      return { icon: "\u2713", color: UI.colors.success };
    }

    const research = activeResearch[agentId];
    if (research && research.techId === techId && !research.completed) {
      const elapsed = worldState.tick - research.startTick;
      const pct = Math.min(100, Math.round((elapsed / research.totalTicks) * 100));
      return { icon: "\u23F3", color: UI.colors.warning, progress: pct };
    }

    return { icon: "\u25CB", color: "rgba(255,255,255,0.15)" };
  }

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
      {/* Three columns */}
      <div style={{ display: "flex", gap: 10 }}>
        {Object.entries(TECH_TREE).map(([branch, techs]) => {
          const cfg = BRANCH_CONFIG[branch];
          return (
            <div key={branch} style={{ flex: 1, minWidth: 0 }}>
              {/* Branch header */}
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                marginBottom: 8,
                padding: "4px 8px",
                ...UI.glassLight,
                borderBottom: `2px solid ${cfg.color}`,
                borderRadius: "4px 4px 0 0",
              }}>
                <span style={{ fontSize: 12 }}>{cfg.icon}</span>
                <span style={{
                  color: cfg.color,
                  fontWeight: 700,
                  fontSize: UI.font.size.xs,
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}>
                  {branch}
                </span>
              </div>

              {/* Tech entries */}
              {techs.map(tech => (
                <div key={tech.id} style={{
                  marginBottom: 8,
                  padding: "6px 8px",
                  background: "rgba(255,255,255,0.02)",
                  borderRadius: 4,
                }}>
                  <div style={{
                    fontSize: UI.font.size.xs,
                    color: UI.colors.text,
                    fontWeight: 600,
                    marginBottom: 4,
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}>
                    <span style={{
                      background: `${cfg.color}25`,
                      color: cfg.color,
                      padding: "0 4px",
                      borderRadius: 3,
                      fontSize: 9,
                      fontWeight: 700,
                      fontFamily: UI.font.mono,
                    }}>
                      T{tech.tier}
                    </span>
                    {tech.name}
                  </div>

                  {/* Agent statuses */}
                  {agents.map(agent => {
                    const status = getTechStatus(tech.id, agent.id);
                    return (
                      <div key={agent.id} style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        fontSize: 9,
                        marginBottom: 2,
                      }}>
                        <span style={{
                          color: status.color,
                          fontWeight: 700,
                          width: 12,
                          textAlign: "center",
                        }}>
                          {status.icon}
                        </span>
                        <span style={{
                          color: agent.color,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          flex: 1,
                        }}>
                          {agent.name}
                        </span>
                        {status.progress !== undefined && (
                          <div style={{
                            width: 30,
                            height: 3,
                            borderRadius: 2,
                            background: "rgba(255,255,255,0.06)",
                            overflow: "hidden",
                          }}>
                            <div style={{
                              width: `${status.progress}%`,
                              height: "100%",
                              background: UI.colors.warning,
                              borderRadius: 2,
                            }} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
