import type { WorldState } from "@agentica/shared";
import { UI, SEASON_CONFIG } from "./styles";

interface TopBarProps {
  worldState: WorldState;
  connected: boolean;
}

export function TopBar({ worldState, connected }: TopBarProps) {
  const season = worldState.season;
  const seasonCfg = season ? SEASON_CONFIG[season.current] || SEASON_CONFIG.summer : null;
  const claimedTiles = worldState.tiles.filter(t => t.ownerId).length;
  const totalTiles = worldState.tiles.length;
  const claimPct = totalTiles > 0 ? Math.round((claimedTiles / totalTiles) * 100) : 0;

  return (
    <div style={{
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
      height: 44,
      ...UI.glass,
      borderRadius: 0,
      borderTop: "none",
      borderLeft: "none",
      borderRight: "none",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "0 16px",
      fontFamily: UI.font.family,
      zIndex: 100,
    }}>
      {/* Left section: Season + Year + Ticks */}
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        {/* Season badge */}
        {seasonCfg && season && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "4px 10px",
            ...UI.glassLight,
            borderRadius: 20,
            border: `1px solid ${seasonCfg.color}33`,
          }}>
            <span style={{ fontSize: 14 }}>{seasonCfg.icon}</span>
            <span style={{
              color: seasonCfg.color,
              fontWeight: 600,
              fontSize: UI.font.size.sm,
            }}>
              {seasonCfg.label}
            </span>
            <span style={{
              color: UI.colors.textMuted,
              fontSize: UI.font.size.xs,
              borderLeft: "1px solid rgba(255,255,255,0.1)",
              paddingLeft: 6,
              marginLeft: 2,
            }}>
              Year {season.year + 1}
            </span>
            <span style={{
              color: UI.colors.textMuted,
              fontSize: UI.font.size.xs,
              borderLeft: "1px solid rgba(255,255,255,0.1)",
              paddingLeft: 6,
              marginLeft: 2,
            }}>
              {season.ticksRemaining} ticks left
            </span>
          </div>
        )}

        {/* Disasters */}
        {worldState.disasters && worldState.disasters.length > 0 && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "4px 10px",
            background: "rgba(239, 68, 68, 0.15)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
            borderRadius: 20,
            color: UI.colors.danger,
            fontSize: UI.font.size.xs,
            fontWeight: 600,
          }}>
            {"\u{1F30B}"} {worldState.disasters[0].type.toUpperCase()} (sev {worldState.disasters[0].severity})
          </div>
        )}
      </div>

      {/* Center section: Tick counter */}
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        fontSize: UI.font.size.sm,
        color: UI.colors.text,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <span style={{ color: UI.colors.textMuted, fontSize: UI.font.size.xs }}>TICK</span>
          <span style={{ fontFamily: UI.font.mono, fontWeight: 600, fontSize: UI.font.size.md }}>
            {worldState.tick}
          </span>
        </div>

        <div style={{ width: 1, height: 16, background: "rgba(255,255,255,0.1)" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <span style={{ fontSize: 12 }}>{"\u{1F464}"}</span>
          <span style={{ fontFamily: UI.font.mono, fontWeight: 600 }}>{worldState.agents.length}</span>
          <span style={{ color: UI.colors.textMuted, fontSize: UI.font.size.xs }}>agents</span>
        </div>

        <div style={{ width: 1, height: 16, background: "rgba(255,255,255,0.1)" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <span style={{ fontSize: 12 }}>{"\u{1F5FA}\u{FE0F}"}</span>
          <span style={{ fontFamily: UI.font.mono, fontWeight: 600 }}>{totalTiles}</span>
          <span style={{ color: UI.colors.textMuted, fontSize: UI.font.size.xs }}>tiles</span>
          <span style={{
            color: UI.colors.accent,
            fontSize: UI.font.size.xs,
            fontFamily: UI.font.mono,
          }}>
            ({claimPct}% claimed)
          </span>
        </div>
      </div>

      {/* Right section: Gallery link + Connection status */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <a
          href="#gallery"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            padding: "4px 10px",
            ...UI.glassLight,
            borderRadius: 20,
            border: "1px solid rgba(255,255,255,0.08)",
            color: UI.colors.text,
            fontSize: UI.font.size.xs,
            fontWeight: 600,
            textDecoration: "none",
            letterSpacing: "0.3px",
          }}
        >
          Asset Gallery
        </a>
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          padding: "4px 10px",
          ...UI.glassLight,
          borderRadius: 20,
          border: `1px solid ${connected ? UI.colors.success : UI.colors.danger}33`,
        }}>
          <div style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: connected ? UI.colors.success : UI.colors.danger,
            boxShadow: connected ? `0 0 6px ${UI.colors.success}` : `0 0 6px ${UI.colors.danger}`,
          }} />
          <span style={{
            color: connected ? UI.colors.success : UI.colors.danger,
            fontSize: UI.font.size.xs,
            fontWeight: 600,
            letterSpacing: "0.5px",
          }}>
            {connected ? "LIVE" : "OFFLINE"}
          </span>
        </div>
      </div>
    </div>
  );
}
