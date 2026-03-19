import { makeNoise2D } from "open-simplex-noise";
import { v4 as uuid } from "uuid";
import type {
  HexCoord,
  Tile,
  TerrainType,
  ResourceDeposit,
  ResourceType,
} from "@agentica/shared";
import { hexesInRadius, hexDistance } from "./hex";

/**
 * Simple seeded PRNG (mulberry32) for deterministic random values
 * independent of the noise function.
 */
function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Map a noise value to a terrain type.
 * Noise returns values in roughly [-1, 1]. We normalise to [0, 1] and bucket.
 */
function terrainFromNoise(value: number): TerrainType {
  const n = (value + 1) / 2; // normalise to 0..1
  if (n < 0.2) return "water";
  if (n < 0.5) return "grass";
  if (n < 0.75) return "forest";
  return "rock";
}

/**
 * Map terrain type to its matching resource type.
 */
function resourceForTerrain(terrain: TerrainType): ResourceType | null {
  switch (terrain) {
    case "grass":
      return "food";
    case "forest":
      return "wood";
    case "rock":
      return "stone";
    case "water":
      return null;
  }
}

/**
 * Generate an island centred on `center` with approximately `targetSize` tiles.
 *
 * @param center   The axial hex coordinate for the island centre.
 * @param targetSize  Approximate number of tiles to produce (±~15 %).
 * @param seed     Optional numeric seed for deterministic generation.
 * @returns        Array of Tile objects.
 */
export function generateIsland(
  center: HexCoord,
  targetSize: number,
  seed: number = 42,
): Tile[] {
  const noise2D = makeNoise2D(seed);
  const rng = mulberry32(seed);

  // Pick a radius large enough that after culling we still have ~targetSize tiles.
  // A hex radius R contains 3R²+3R+1 tiles. We cull ~20% of edge tiles,
  // so we want the raw tile count to be about targetSize / 0.80.
  const needed = targetSize / 0.8;
  let radius = 0;
  while (3 * radius * radius + 3 * radius + 1 < needed) {
    radius++;
  }

  const allCoords = hexesInRadius(center, radius);

  // Use a second noise layer for the island shape mask.
  const shapeNoise = makeNoise2D(seed + 1000);

  const tiles: Tile[] = [];

  for (const coord of allCoords) {
    const dist = hexDistance(center, coord);
    const maxDist = radius;

    // Normalised distance from centre (0 at centre, 1 at edge)
    const normDist = dist / Math.max(maxDist, 1);

    // Shape mask: only drop tiles near the very edge for an organic outline.
    // Centre tiles are always kept; edge tiles get a noise-modulated chance of removal.
    const shapeSample = (shapeNoise(coord.q * 0.3, coord.r * 0.3) + 1) / 2; // 0..1
    // Only consider dropping tiles in the outer 40% ring
    if (normDist > 0.6) {
      const dropChance = (normDist - 0.6) / 0.4; // 0..1 across outer ring
      if (shapeSample < dropChance * 0.6) {
        continue; // drop this tile
      }
    }

    // Terrain noise (different frequency for variety)
    const terrainSample = noise2D(coord.q * 0.15, coord.r * 0.15);
    const terrain = terrainFromNoise(terrainSample);

    // Elevation noise
    const elevSample = noise2D(coord.q * 0.2 + 100, coord.r * 0.2 + 100);
    let elevation: number;
    if (terrain === "water") {
      elevation = 1;
    } else {
      // Map [-1,1] to [1,5]
      elevation = Math.round(((elevSample + 1) / 2) * 4 + 1);
      elevation = Math.max(1, Math.min(5, elevation));
    }

    // Resource deposit
    let resource: ResourceDeposit | null = null;
    const resType = resourceForTerrain(terrain);
    if (resType !== null) {
      // ~70 % chance to have a resource deposit
      if (rng() < 0.7) {
        const richness = Math.floor(rng() * 10) + 1; // 1-10
        resource = { type: resType, richness };
      }
    }

    tiles.push({
      id: uuid(),
      coord,
      terrain,
      resource,
      ownerId: null,
      structure: null,
      structureDescription: null,
      elevation,
      islandId: "",   // set by World after generation
      troops: null,
      depletionLevel: 0,
    });
  }

  return tiles;
}
