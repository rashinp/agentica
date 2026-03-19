import type { WorldState } from "@agentica/shared";

interface HUDProps {
  worldState: WorldState;
  connected: boolean;
}

export function HUD({ worldState, connected }: HUDProps) {
  return (
    <div style={{
      position: "absolute", top: 16, left: 16, color: "white", fontFamily: "monospace",
      fontSize: 14, background: "rgba(0,0,0,0.7)", padding: 12, borderRadius: 8, minWidth: 200,
    }}>
      <div style={{ marginBottom: 8, fontSize: 16, fontWeight: "bold" }}>AGENTICA</div>
      <div>Tick: {worldState.tick}</div>
      <div>Agents: {worldState.agents.length}</div>
      <div>Tiles: {worldState.tiles.length}</div>
      <div style={{ marginTop: 8, color: connected ? "#4ade80" : "#ef4444" }}>
        {connected ? "LIVE" : "DISCONNECTED"}
      </div>
    </div>
  );
}
