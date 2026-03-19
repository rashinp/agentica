import { describe, it, expect } from "vitest";
import { generateIsland } from "../island";

describe("generateIsland", () => {
  it("generates approximately the requested number of tiles", () => {
    const tiles = generateIsland({ q: 0, r: 0 }, 60);
    expect(tiles.length).toBeGreaterThanOrEqual(50);
    expect(tiles.length).toBeLessThanOrEqual(70);
  });

  it("all tiles have valid terrain types", () => {
    const tiles = generateIsland({ q: 0, r: 0 }, 60);
    const validTerrains = ["grass", "forest", "rock", "water"];
    for (const tile of tiles) {
      expect(validTerrains).toContain(tile.terrain);
    }
  });

  it("tiles have elevation between 1 and 5", () => {
    const tiles = generateIsland({ q: 0, r: 0 }, 60);
    for (const tile of tiles) {
      expect(tile.elevation).toBeGreaterThanOrEqual(1);
      expect(tile.elevation).toBeLessThanOrEqual(5);
    }
  });

  it("resource deposits match terrain type", () => {
    const tiles = generateIsland({ q: 0, r: 0 }, 60);
    for (const tile of tiles) {
      if (tile.resource) {
        if (tile.terrain === "grass") expect(tile.resource.type).toBe("food");
        if (tile.terrain === "forest") expect(tile.resource.type).toBe("wood");
        if (tile.terrain === "rock") expect(tile.resource.type).toBe("stone");
        expect(tile.terrain).not.toBe("water");
      }
    }
  });

  it("water tiles have no resources", () => {
    const tiles = generateIsland({ q: 0, r: 0 }, 60);
    const waterTiles = tiles.filter((t) => t.terrain === "water");
    for (const tile of waterTiles) {
      expect(tile.resource).toBeNull();
    }
  });

  it("generates different islands with different seeds", () => {
    const island1 = generateIsland({ q: 0, r: 0 }, 60, 1);
    const island2 = generateIsland({ q: 0, r: 0 }, 60, 2);
    const terrains1 = island1.map((t) => t.terrain).join(",");
    const terrains2 = island2.map((t) => t.terrain).join(",");
    expect(terrains1).not.toBe(terrains2);
  });
});
