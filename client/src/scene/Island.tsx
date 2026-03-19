import { useMemo } from "react";
import type { WorldState, Tile } from "@agentica/shared";
import { HexTile } from "./HexTile";
import { Structure } from "./Structure";

interface IslandProps {
  worldState: WorldState;
  onSelectTile: (tile: Tile) => void;
}

// Check if a hex coordinate has all 6 neighbors present in the tile set
function computeEdgeTiles(tiles: Tile[]): Set<string> {
  const tileSet = new Set(tiles.map((t) => `${t.coord.q},${t.coord.r}`));
  const edgeSet = new Set<string>();

  const directions = [
    { q: 1, r: 0 },
    { q: 1, r: -1 },
    { q: 0, r: -1 },
    { q: -1, r: 0 },
    { q: -1, r: 1 },
    { q: 0, r: 1 },
  ];

  for (const tile of tiles) {
    const { q, r } = tile.coord;
    const neighborCount = directions.filter((d) =>
      tileSet.has(`${q + d.q},${r + d.r}`)
    ).length;
    if (neighborCount < 6) {
      edgeSet.add(`${q},${r}`);
    }
  }

  return edgeSet;
}

export function Island({ worldState, onSelectTile }: IslandProps) {
  const agentColors = new Map(worldState.agents.map((a) => [a.id, a.color]));

  const edgeTiles = useMemo(
    () => computeEdgeTiles(worldState.tiles),
    [worldState.tiles]
  );

  return (
    <group>
      {worldState.tiles.map((tile) => (
        <group key={tile.id}>
          <HexTile
            tile={tile}
            ownerColor={tile.ownerId ? agentColors.get(tile.ownerId) ?? null : null}
            onSelect={onSelectTile}
            isEdge={edgeTiles.has(`${tile.coord.q},${tile.coord.r}`)}
          />
          {tile.structure && (
            <Structure
              type={tile.structure}
              q={tile.coord.q}
              r={tile.coord.r}
              elevation={tile.elevation}
              color={tile.ownerId ? agentColors.get(tile.ownerId) ?? "#888" : "#888"}
            />
          )}
        </group>
      ))}
    </group>
  );
}
