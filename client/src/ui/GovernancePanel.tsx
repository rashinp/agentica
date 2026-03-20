import type { WorldState } from "@agentica/shared";
import { UI } from "./styles";

interface GovernancePanelProps {
  worldState: WorldState;
}

const BORDER_CONFIG: Record<string, { color: string; icon: string }> = {
  open: { color: UI.colors.success, icon: "\u{1F513}" },
  restricted: { color: UI.colors.warning, icon: "\u{26A0}\u{FE0F}" },
  closed: { color: UI.colors.danger, icon: "\u{1F512}" },
};

export function GovernancePanel({ worldState }: GovernancePanelProps) {
  const nations = worldState.nations || [];
  const agentNames = new Map(worldState.agents.map(a => [a.id, { name: a.name, color: a.color }]));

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
      {nations.length === 0 ? (
        <div style={{ color: UI.colors.textMuted, fontSize: UI.font.size.xs, padding: "8px 0" }}>
          No nations founded yet. Civilization awaits.
        </div>
      ) : (
        nations.map(nation => {
          const leader = agentNames.get(nation.leaderId);
          const borderCfg = BORDER_CONFIG[nation.laws.borderPolicy] || BORDER_CONFIG.open;
          return (
            <div key={nation.id} style={{
              ...UI.glassLight,
              padding: "10px 12px",
              marginBottom: 8,
              borderLeft: `3px solid ${leader?.color || UI.colors.accent}`,
            }}>
              {/* Nation name */}
              <div style={{
                fontWeight: 700,
                fontSize: UI.font.size.md,
                color: UI.colors.textBright,
                marginBottom: 4,
              }}>
                {"\u{1F3F3}\u{FE0F}"} {nation.name}
              </div>

              {/* Description */}
              {nation.description && (
                <div style={{
                  fontSize: UI.font.size.xs,
                  color: UI.colors.textMuted,
                  fontStyle: "italic",
                  marginBottom: 6,
                  lineHeight: 1.4,
                }}>
                  {nation.description}
                </div>
              )}

              {/* Leader + Members */}
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 8,
                fontSize: UI.font.size.xs,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <span style={{ color: UI.colors.textMuted }}>Leader:</span>
                  <div style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    background: leader?.color || UI.colors.textMuted,
                  }} />
                  <span style={{ color: leader?.color || UI.colors.text, fontWeight: 600 }}>
                    {leader?.name || "Unknown"}
                  </span>
                </div>
                <div style={{ width: 1, height: 12, background: "rgba(255,255,255,0.1)" }} />
                <span style={{ color: UI.colors.textMuted }}>
                  {nation.memberIds.length} member{nation.memberIds.length !== 1 ? "s" : ""}
                </span>
              </div>

              {/* Laws as pills */}
              <div style={{
                display: "flex",
                gap: 6,
                flexWrap: "wrap",
              }}>
                <LawPill label="Tax" value={`${nation.laws.taxRate}%`} color={UI.colors.warning} />
                <LawPill label="Tariff" value={`${nation.laws.tariff}%`} color={UI.colors.warning} />
                <LawPill
                  label="Border"
                  value={`${borderCfg.icon} ${nation.laws.borderPolicy}`}
                  color={borderCfg.color}
                />
                <LawPill label="Levy" value={`${nation.laws.militaryLevy}%`} color={UI.colors.danger} />
              </div>

              {/* Pending members */}
              {nation.pendingMemberIds.length > 0 && (
                <div style={{
                  marginTop: 6,
                  fontSize: 9,
                  color: UI.colors.textMuted,
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  flexWrap: "wrap",
                }}>
                  <span>Pending:</span>
                  {nation.pendingMemberIds.map(id => {
                    const a = agentNames.get(id);
                    return (
                      <span key={id} style={{
                        color: a?.color || UI.colors.textMuted,
                        fontWeight: 600,
                      }}>
                        {a?.name || id}
                      </span>
                    );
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

function LawPill({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      gap: 3,
      padding: "2px 8px",
      background: `${color}12`,
      border: `1px solid ${color}25`,
      borderRadius: 4,
      fontSize: 9,
    }}>
      <span style={{ color: UI.colors.textMuted }}>{label}:</span>
      <span style={{ color, fontWeight: 600, fontFamily: UI.font.mono }}>{value}</span>
    </div>
  );
}
