import type { WorldState } from "@agentica/shared";

interface HUDProps {
  worldState: WorldState;
  connected: boolean;
}

const SEASON_CONFIG: Record<string, { icon: string; color: string; label: string }> = {
  spring: { icon: "\u{1F331}", color: "#4ade80", label: "Spring" },
  summer: { icon: "\u{2600}\u{FE0F}", color: "#facc15", label: "Summer" },
  autumn: { icon: "\u{1F342}", color: "#f97316", label: "Autumn" },
  winter: { icon: "\u{2744}\u{FE0F}", color: "#60a5fa", label: "Winter" },
};

export function HUD({ worldState, connected }: HUDProps) {
  const season = worldState.season;
  const seasonCfg = season ? SEASON_CONFIG[season.current] || SEASON_CONFIG.summer : null;

  return (
    <div style={{
      position: "absolute", top: 16, left: 16, color: "white", fontFamily: "monospace",
      fontSize: 14, background: "rgba(0,0,0,0.7)", padding: 12, borderRadius: 8, minWidth: 200,
    }}>
      <div style={{ marginBottom: 8, fontSize: 16, fontWeight: "bold" }}>AGENTICA</div>
      <div>Tick: {worldState.tick}</div>
      <div>Agents: {worldState.agents.length}</div>
      <div>Tiles: {worldState.tiles.length}</div>

      {/* Season indicator */}
      {seasonCfg && season && (
        <div style={{
          marginTop: 10, padding: "6px 8px", borderRadius: 6,
          background: "rgba(255,255,255,0.08)",
          border: `1px solid ${seasonCfg.color}33`,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
            <span style={{ fontSize: 16 }}>{seasonCfg.icon}</span>
            <span style={{ color: seasonCfg.color, fontWeight: "bold", fontSize: 13 }}>
              {seasonCfg.label}
            </span>
            <span style={{ color: "#94a3b8", fontSize: 11, marginLeft: "auto" }}>
              Year {season.year + 1}
            </span>
          </div>
          <div style={{ fontSize: 10, color: "#94a3b8" }}>
            {season.ticksRemaining} tick{season.ticksRemaining !== 1 ? "s" : ""} remaining
          </div>
        </div>
      )}

      {worldState.disasters && worldState.disasters.length > 0 && (
        <div style={{ color: "#ef4444", marginTop: 4, fontWeight: "bold", fontSize: 12 }}>
          DISASTER: {worldState.disasters[0].type.toUpperCase()} (severity {worldState.disasters[0].severity})
        </div>
      )}

      <div style={{ marginTop: 8, color: connected ? "#4ade80" : "#ef4444" }}>
        {connected ? "LIVE" : "DISCONNECTED"}
      </div>
    </div>
  );
}
