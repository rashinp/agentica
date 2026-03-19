import type { WorldState, Tile } from "@agentica/shared";
import { HexTile } from "./HexTile";
import { Structure } from "./Structure";

interface IslandProps {
  worldState: WorldState;
  onSelectTile: (tile: Tile) => void;
}

export function Island({ worldState, onSelectTile }: IslandProps) {
  const agentColors = new Map(worldState.agents.map((a) => [a.id, a.color]));

  return (
    <group>
      {worldState.tiles.map((tile) => (
        <group key={tile.id}>
          <HexTile
            tile={tile}
            ownerColor={tile.ownerId ? agentColors.get(tile.ownerId) ?? null : null}
            onSelect={onSelectTile}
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
