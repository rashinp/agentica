import type { Tile, WorldState } from "@agentica/shared";
import { UI } from "./styles";

interface TilePopupProps {
  tile: Tile | null;
  worldState: WorldState;
}

const TERRAIN_ICONS: Record<string, string> = {
  grass: "\u{1F33F}",
  forest: "\u{1F332}",
  rock: "\u{26F0}\u{FE0F}",
  water: "\u{1F30A}",
};

const RESOURCE_ICONS: Record<string, string> = {
  food: "\u{1F33E}",
  wood: "\u{1FAB5}",
  stone: "\u{1FAA8}",
  gold: "\u{1F4B0}",
  iron_ore: "\u{26CF}\u{FE0F}",
  iron_bars: "\u{1F529}",
  tools: "\u{1F6E0}\u{FE0F}",
  weapons: "\u{2694}\u{FE0F}",
  siege_engines: "\u{1F3F0}",
};

export function TilePopup({ tile, worldState }: TilePopupProps) {
  if (!tile) return null;

  const owner = tile.ownerId ? worldState.agents.find(a => a.id === tile.ownerId) : null;
  const underSiege = worldState.sieges?.some(
    s => s.tileCoord.q === tile.coord.q && s.tileCoord.r === tile.coord.r
  );
  const terrainIcon = TERRAIN_ICONS[tile.terrain] || "\u{2753}";
  const resIcon = tile.resource ? (RESOURCE_ICONS[tile.resource.type] || "\u{1F4E6}") : null;

  return (
    <div style={{
      position: "absolute",
      bottom: 16,
      left: "50%",
      transform: "translateX(-50%)",
      ...UI.glass,
      padding: "8px 16px",
      display: "flex",
      alignItems: "center",
      gap: 16,
      fontFamily: UI.font.family,
      fontSize: UI.font.size.sm,
      color: UI.colors.text,
      zIndex: 50,
      maxWidth: 600,
      whiteSpace: "nowrap",
    }}>
      {/* Coordinates */}
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        <span style={{
          fontFamily: UI.font.mono,
          fontSize: UI.font.size.xs,
          color: UI.colors.textMuted,
          background: "rgba(255,255,255,0.06)",
          padding: "2px 6px",
          borderRadius: 4,
        }}>
          {tile.coord.q},{tile.coord.r}
        </span>
      </div>

      {/* Terrain */}
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        <span>{terrainIcon}</span>
        <span style={{ textTransform: "capitalize" }}>{tile.terrain}</span>
      </div>

      {/* Elevation */}
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        <span style={{ color: UI.colors.textMuted, fontSize: UI.font.size.xs }}>ELV</span>
        <span style={{ fontFamily: UI.font.mono }}>{tile.elevation.toFixed(1)}</span>
      </div>

      {/* Resource */}
      {tile.resource && (
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <span>{resIcon}</span>
          <span style={{ textTransform: "capitalize" }}>{tile.resource.type.replace("_", " ")}</span>
          <span style={{
            fontFamily: UI.font.mono,
            color: UI.colors.warning,
            fontSize: UI.font.size.xs,
          }}>
            r{tile.resource.richness}
          </span>
          {tile.depletionLevel > 0 && (
            <div style={{
              width: 40,
              height: 4,
              borderRadius: 2,
              background: "rgba(255,255,255,0.08)",
              overflow: "hidden",
              display: "inline-block",
              verticalAlign: "middle",
            }}>
              <div style={{
                width: `${100 - tile.depletionLevel}%`,
                height: "100%",
                background: tile.depletionLevel > 70 ? UI.colors.danger : tile.depletionLevel > 40 ? UI.colors.warning : UI.colors.success,
                borderRadius: 2,
              }} />
            </div>
          )}
        </div>
      )}

      {/* Divider */}
      {(owner || tile.structure || (tile.troops && tile.troops.count > 0)) && (
        <div style={{ width: 1, height: 16, background: "rgba(255,255,255,0.1)" }} />
      )}

      {/* Owner */}
      {owner && (
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <div style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: owner.color,
          }} />
          <span style={{ color: owner.color, fontWeight: 600 }}>{owner.name}</span>
        </div>
      )}

      {/* Structure */}
      {tile.structure && (
        <div style={{
          padding: "2px 8px",
          background: "rgba(255,255,255,0.06)",
          borderRadius: 4,
          fontSize: UI.font.size.xs,
          textTransform: "capitalize",
        }}>
          {tile.structure.replace("_", " ")}
        </div>
      )}

      {/* Troops */}
      {tile.troops && tile.troops.count > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: 4, color: UI.colors.danger }}>
          {"\u{2694}\u{FE0F}"} <span style={{ fontFamily: UI.font.mono }}>{tile.troops.count}</span>
        </div>
      )}

      {/* Siege indicator */}
      {underSiege && (
        <div style={{
          padding: "2px 8px",
          background: "rgba(239, 68, 68, 0.2)",
          border: "1px solid rgba(239, 68, 68, 0.4)",
          borderRadius: 4,
          color: UI.colors.danger,
          fontSize: UI.font.size.xs,
          fontWeight: 700,
          letterSpacing: "0.5px",
        }}>
          SIEGE
        </div>
      )}
    </div>
  );
}
