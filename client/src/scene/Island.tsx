import { useMemo } from "react";
import { Bvh } from "@react-three/drei";
import type { WorldState, Tile, Island as IslandType } from "@agentica/shared";
import { HexTile } from "./HexTile";
import { Structure } from "./Structure";
import { InstancedTrees, InstancedGrass, InstancedBoulders, InstancedFlowers } from "./InstancedObjects";
import {
  TroopMarkers,
  BattleEffects,
  WarZoneIndicators,
  CitizenActivity,
  DamageIndicator,
  ResourceGatherAnimation,
  DisasterEffects,
  TerritoryLabels,
} from "./Animations";

const HEX_SIZE = 1;
const ISLAND_BASE_Y = -2.2;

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

/** Renders a dark semi-transparent hex silhouette for tiles on hidden islands */
function FogTile({ tile }: { tile: Tile }) {
  const x = HEX_SIZE * (Math.sqrt(3) * tile.coord.q + (Math.sqrt(3) / 2) * tile.coord.r);
  const z = HEX_SIZE * (3 / 2) * tile.coord.r;
  const height = tile.elevation * 0.4;

  return (
    <group position={[x, ISLAND_BASE_Y, z]}>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[HEX_SIZE * 0.95, HEX_SIZE * 0.95, height, 6]} />
        <meshStandardMaterial
          color="#1a1a2e"
          transparent
          opacity={0.3}
          roughness={1}
          flatShading
        />
      </mesh>
    </group>
  );
}

export function Island({ worldState, onSelectTile }: IslandProps) {
  const agentColors = new Map(worldState.agents.map((a) => [a.id, a.color]));
  const agentAges = new Map(worldState.agents.map((a) => [a.id, (a as any).age || "tribal"]));

  // Build island lookup: islandId → Island
  const islandMap = useMemo(() => {
    const map = new Map<string, IslandType>();
    for (const island of worldState.islands || []) {
      map.set(island.id, island);
    }
    return map;
  }, [worldState.islands]);

  const edgeTiles = useMemo(
    () => computeEdgeTiles(worldState.tiles),
    [worldState.tiles]
  );

  // Separate tiles into visible (non-hidden islands) and fog (hidden islands)
  const { visibleTiles, fogTiles } = useMemo(() => {
    const visible: Tile[] = [];
    const fog: Tile[] = [];
    for (const tile of worldState.tiles) {
      const island = islandMap.get(tile.islandId);
      if (island && island.isHidden) {
        fog.push(tile);
      } else {
        visible.push(tile);
      }
    }
    return { visibleTiles: visible, fogTiles: fog };
  }, [worldState.tiles, islandMap]);

  return (
    <group>
      {/* Instanced rendering for repeated decorations — massive draw call reduction */}
      <InstancedTrees tiles={visibleTiles} />
      <InstancedGrass tiles={visibleTiles} />
      <InstancedBoulders tiles={visibleTiles} />
      <InstancedFlowers tiles={visibleTiles} />

      {/* Render visible tiles with Bvh for automatic frustum culling */}
      <Bvh firstHitOnly>
        {visibleTiles.map((tile) => (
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
                age={tile.ownerId ? agentAges.get(tile.ownerId) : undefined}
              />
            )}
          </group>
        ))}
      </Bvh>

      {/* Render fog tiles as dark silhouettes for hidden islands */}
      {fogTiles.map((tile) => (
        <FogTile key={tile.id} tile={tile} />
      ))}

      {/* Animation layer */}
      <TroopMarkers worldState={worldState} />
      <BattleEffects worldState={worldState} />
      <WarZoneIndicators worldState={worldState} />
      <CitizenActivity worldState={worldState} />
      <DamageIndicator worldState={worldState} />
      <ResourceGatherAnimation worldState={worldState} />
      <DisasterEffects worldState={worldState} />
      <TerritoryLabels worldState={worldState} />
    </group>
  );
}
