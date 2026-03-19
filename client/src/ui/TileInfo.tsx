import type { Tile, WorldState } from "@agentica/shared";

interface TileInfoProps {
  tile: Tile | null;
  worldState: WorldState;
}

export function TileInfo({ tile, worldState }: TileInfoProps) {
  if (!tile) return null;
  const owner = tile.ownerId ? worldState.agents.find((a) => a.id === tile.ownerId) : null;

  return (
    <div style={{
      position: "absolute", bottom: 16, left: 16, color: "white", fontFamily: "monospace",
      fontSize: 13, background: "rgba(0,0,0,0.7)", padding: 12, borderRadius: 8, minWidth: 220,
    }}>
      <div style={{ fontWeight: "bold", marginBottom: 6 }}>Tile ({tile.coord.q}, {tile.coord.r})</div>
      <div>Terrain: {tile.terrain}</div>
      <div>Elevation: {tile.elevation}</div>
      {tile.resource && <div>Resource: {tile.resource.type} (richness: {tile.resource.richness})</div>}
      {owner && <div style={{ color: owner.color }}>Owner: {owner.name}</div>}
      {tile.structure && <div>Structure: {tile.structure}</div>}
      {tile.structureDescription && (
        <div style={{ fontStyle: "italic", marginTop: 4, fontSize: 11 }}>"{tile.structureDescription}"</div>
      )}
      {tile.troops && tile.troops.count > 0 && (
        <div style={{ color: "#ef4444" }}>
          Troops: {tile.troops.count} ({worldState.agents.find(a => a.id === tile.troops!.ownerId)?.name || "?"})
        </div>
      )}
      {worldState.sieges?.some(s => s.tileCoord.q === tile.coord.q && s.tileCoord.r === tile.coord.r) && (
        <div style={{ color: "#ef4444", fontWeight: "bold" }}>UNDER SIEGE</div>
      )}
    </div>
  );
}
