import type { WorldState } from "@agentica/shared";
import { UI } from "./styles";

interface MilitaryPanelProps {
  worldState: WorldState;
}

export function MilitaryPanel({ worldState }: MilitaryPanelProps) {
  const activeSieges = worldState.sieges || [];
  const wars = worldState.warDeclarations || [];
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
      {wars.length === 0 && activeSieges.length === 0 && (
        <div style={{ color: UI.colors.textMuted, fontSize: UI.font.size.xs, padding: "8px 0" }}>
          No active conflicts. Peace reigns... for now.
        </div>
      )}

      {/* War declarations as cards */}
      {wars.length > 0 && (
        <>
          <div style={{
            fontSize: UI.font.size.xs,
            color: UI.colors.textMuted,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.5px",
            marginBottom: 6,
          }}>
            War Declarations
          </div>
          {wars.map(w => {
            const attacker = agentNames.get(w.attackerId);
            const defender = agentNames.get(w.defenderId);
            const active = w.activeAfterTick <= worldState.tick;
            return (
              <div key={w.id} style={{
                ...UI.glassLight,
                padding: "8px 10px",
                marginBottom: 6,
                display: "flex",
                alignItems: "center",
                gap: 8,
                borderLeft: `3px solid ${UI.colors.danger}`,
              }}>
                <span style={{
                  color: attacker?.color || UI.colors.text,
                  fontWeight: 600,
                  fontSize: UI.font.size.sm,
                }}>
                  {attacker?.name || "?"}
                </span>

                <span style={{
                  padding: "2px 8px",
                  background: active ? "rgba(239, 68, 68, 0.2)" : "rgba(148, 163, 184, 0.15)",
                  border: `1px solid ${active ? "rgba(239, 68, 68, 0.4)" : "rgba(148, 163, 184, 0.2)"}`,
                  borderRadius: 4,
                  fontSize: UI.font.size.xs,
                  fontWeight: 700,
                  color: active ? UI.colors.danger : UI.colors.textMuted,
                  letterSpacing: "0.5px",
                }}>
                  VS
                </span>

                <span style={{
                  color: defender?.color || UI.colors.text,
                  fontWeight: 600,
                  fontSize: UI.font.size.sm,
                }}>
                  {defender?.name || "?"}
                </span>

                {!active && (
                  <span style={{
                    marginLeft: "auto",
                    color: UI.colors.textMuted,
                    fontSize: UI.font.size.xs,
                    fontFamily: UI.font.mono,
                  }}>
                    in {w.activeAfterTick - worldState.tick}t
                  </span>
                )}
                {active && (
                  <span style={{
                    marginLeft: "auto",
                    color: UI.colors.danger,
                    fontSize: UI.font.size.xs,
                    fontWeight: 700,
                  }}>
                    ACTIVE
                  </span>
                )}
              </div>
            );
          })}
        </>
      )}

      {/* Sieges with progress */}
      {activeSieges.length > 0 && (
        <>
          <div style={{
            fontSize: UI.font.size.xs,
            color: UI.colors.textMuted,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.5px",
            marginTop: wars.length > 0 ? 10 : 0,
            marginBottom: 6,
          }}>
            Active Sieges
          </div>
          {activeSieges.map(s => {
            const attacker = agentNames.get(s.attackerId);
            const defender = agentNames.get(s.defenderId);
            const ticksElapsed = worldState.tick - s.startTick;
            const progressPct = Math.min(100, (ticksElapsed / 10) * 100); // assume ~10 ticks for siege
            return (
              <div key={s.id} style={{
                ...UI.glassLight,
                padding: "8px 10px",
                marginBottom: 6,
                borderLeft: `3px solid ${UI.colors.warning}`,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
                  <span style={{ color: attacker?.color, fontWeight: 600, fontSize: UI.font.size.sm }}>
                    {attacker?.name || "?"}
                  </span>
                  <span style={{ color: UI.colors.textMuted, fontSize: UI.font.size.xs }}>{"\u2192"}</span>
                  <span style={{ color: defender?.color, fontWeight: 600, fontSize: UI.font.size.sm }}>
                    {defender?.name || "?"}
                  </span>
                  <span style={{
                    marginLeft: "auto",
                    fontFamily: UI.font.mono,
                    fontSize: UI.font.size.xs,
                    color: UI.colors.textMuted,
                  }}>
                    ({s.tileCoord.q},{s.tileCoord.r})
                  </span>
                </div>
                {/* Siege progress bar */}
                <div style={{
                  height: 4,
                  borderRadius: 2,
                  background: "rgba(255,255,255,0.06)",
                  overflow: "hidden",
                }}>
                  <div style={{
                    width: `${progressPct}%`,
                    height: "100%",
                    background: `linear-gradient(to right, ${UI.colors.warning}, ${UI.colors.danger})`,
                    borderRadius: 2,
                    transition: "width 0.3s ease",
                  }} />
                </div>
                <div style={{
                  fontSize: 9,
                  color: UI.colors.textMuted,
                  fontFamily: UI.font.mono,
                  marginTop: 2,
                }}>
                  {ticksElapsed} ticks | {s.attackerTroops} troops
                </div>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
