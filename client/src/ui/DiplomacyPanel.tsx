import type { WorldState } from "@agentica/shared";
import { UI } from "./styles";

interface DiplomacyPanelProps {
  worldState: WorldState;
}

const TREATY_CONFIG: Record<string, { label: string; color: string; icon: string }> = {
  non_aggression: { label: "NAP", color: "#60a5fa", icon: "\u{1F6E1}\u{FE0F}" },
  trade_agreement: { label: "Trade", color: "#fbbf24", icon: "\u{1F4B1}" },
  alliance: { label: "Alliance", color: "#a78bfa", icon: "\u{2B50}" },
  peace: { label: "Peace", color: "#4ade80", icon: "\u{1F54A}\u{FE0F}" },
};

export function DiplomacyPanel({ worldState }: DiplomacyPanelProps) {
  const treaties = worldState.treaties || [];
  const activeTreaties = treaties.filter(t => t.active);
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
      {activeTreaties.length === 0 && (
        <div style={{ color: UI.colors.textMuted, fontSize: UI.font.size.xs, padding: "8px 0" }}>
          No active treaties. Diplomacy awaits.
        </div>
      )}

      {activeTreaties.map(t => {
        const a = agentNames.get(t.agentAId);
        const b = agentNames.get(t.agentBId);
        const remaining = (t.startTick + t.duration) - worldState.tick;
        const cfg = TREATY_CONFIG[t.type] || { label: t.type, color: UI.colors.textMuted, icon: "\u{1F4DC}" };
        const progressPct = t.duration > 0 ? Math.max(0, (remaining / t.duration) * 100) : 0;

        return (
          <div key={t.id} style={{
            ...UI.glassLight,
            padding: "8px 10px",
            marginBottom: 6,
            borderLeft: `3px solid ${cfg.color}`,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
              {/* Treaty badge */}
              <span style={{
                padding: "2px 8px",
                background: `${cfg.color}20`,
                border: `1px solid ${cfg.color}40`,
                borderRadius: 4,
                fontSize: UI.font.size.xs,
                fontWeight: 700,
                color: cfg.color,
                display: "flex",
                alignItems: "center",
                gap: 3,
              }}>
                {cfg.icon} {cfg.label}
              </span>

              <span style={{ color: a?.color, fontWeight: 600, fontSize: UI.font.size.sm }}>
                {a?.name || "?"}
              </span>
              <span style={{ color: UI.colors.textMuted, fontSize: UI.font.size.xs }}>{"\u2194"}</span>
              <span style={{ color: b?.color, fontWeight: 600, fontSize: UI.font.size.sm }}>
                {b?.name || "?"}
              </span>

              <span style={{
                marginLeft: "auto",
                fontFamily: UI.font.mono,
                fontSize: UI.font.size.xs,
                color: remaining <= 5 ? UI.colors.warning : UI.colors.textMuted,
              }}>
                {remaining}t
              </span>
            </div>

            {/* Duration bar */}
            <div style={{
              height: 3,
              borderRadius: 2,
              background: "rgba(255,255,255,0.06)",
              overflow: "hidden",
            }}>
              <div style={{
                width: `${progressPct}%`,
                height: "100%",
                background: cfg.color,
                borderRadius: 2,
                opacity: 0.5,
                transition: "width 0.3s ease",
              }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
