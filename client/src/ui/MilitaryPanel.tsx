import type { WorldState } from "@agentica/shared";

interface MilitaryPanelProps {
  worldState: WorldState;
}

export function MilitaryPanel({ worldState }: MilitaryPanelProps) {
  const activeSieges = worldState.sieges || [];
  const wars = worldState.warDeclarations || [];
  const agentNames = new Map(worldState.agents.map(a => [a.id, { name: a.name, color: a.color }]));

  if (activeSieges.length === 0 && wars.length === 0) return null;

  return (
    <div style={{
      position: "absolute", top: 16, right: 240, color: "white", fontFamily: "monospace",
      fontSize: 11, background: "rgba(0,0,0,0.7)", padding: 12, borderRadius: 8,
      maxWidth: 260, maxHeight: 300, overflowY: "auto",
    }}>
      <div style={{ fontWeight: "bold", marginBottom: 6, color: "#ef4444" }}>MILITARY</div>

      {wars.length > 0 && (
        <>
          <div style={{ color: "#f59e0b", marginBottom: 4, fontSize: 10 }}>WAR DECLARATIONS</div>
          {wars.map(w => {
            const attacker = agentNames.get(w.attackerId);
            const defender = agentNames.get(w.defenderId);
            const active = w.activeAfterTick <= worldState.tick;
            return (
              <div key={w.id} style={{ marginBottom: 3 }}>
                <span style={{ color: attacker?.color }}>{attacker?.name}</span>
                {" vs "}
                <span style={{ color: defender?.color }}>{defender?.name}</span>
                {!active && <span style={{ color: "#94a3b8" }}> (active in {w.activeAfterTick - worldState.tick} ticks)</span>}
                {active && <span style={{ color: "#ef4444" }}> ACTIVE</span>}
              </div>
            );
          })}
        </>
      )}

      {activeSieges.length > 0 && (
        <>
          <div style={{ color: "#f59e0b", marginTop: 6, marginBottom: 4, fontSize: 10 }}>ACTIVE SIEGES</div>
          {activeSieges.map(s => {
            const attacker = agentNames.get(s.attackerId);
            const defender = agentNames.get(s.defenderId);
            return (
              <div key={s.id} style={{ marginBottom: 3 }}>
                <span style={{ color: attacker?.color }}>{attacker?.name}</span>
                {" → "}
                <span style={{ color: defender?.color }}>{defender?.name}</span>
                <span style={{ color: "#94a3b8" }}> ({s.tileCoord.q},{s.tileCoord.r}) tick {worldState.tick - s.startTick}</span>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}
