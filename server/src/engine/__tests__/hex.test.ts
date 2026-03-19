import { describe, it, expect } from "vitest";
import {
  hexNeighbors,
  hexDistance,
  hexToId,
  idToHex,
  hexRing,
  hexesInRadius,
} from "../hex";

describe("hexToId / idToHex", () => {
  it("converts hex coord to string id and back", () => {
    expect(hexToId({ q: 3, r: -2 })).toBe("3,-2");
    expect(idToHex("3,-2")).toEqual({ q: 3, r: -2 });
  });
});

describe("hexNeighbors", () => {
  it("returns 6 neighbors for a hex", () => {
    const neighbors = hexNeighbors({ q: 0, r: 0 });
    expect(neighbors).toHaveLength(6);
    expect(neighbors).toContainEqual({ q: 1, r: 0 });
    expect(neighbors).toContainEqual({ q: -1, r: 0 });
    expect(neighbors).toContainEqual({ q: 0, r: 1 });
    expect(neighbors).toContainEqual({ q: 0, r: -1 });
    expect(neighbors).toContainEqual({ q: 1, r: -1 });
    expect(neighbors).toContainEqual({ q: -1, r: 1 });
  });
});

describe("hexDistance", () => {
  it("returns 0 for same hex", () => {
    expect(hexDistance({ q: 0, r: 0 }, { q: 0, r: 0 })).toBe(0);
  });
  it("returns 1 for adjacent hex", () => {
    expect(hexDistance({ q: 0, r: 0 }, { q: 1, r: 0 })).toBe(1);
  });
  it("returns correct distance for far hex", () => {
    expect(hexDistance({ q: 0, r: 0 }, { q: 3, r: -3 })).toBe(3);
  });
});

describe("hexRing", () => {
  it("returns 1 hex for radius 0", () => {
    const ring = hexRing({ q: 0, r: 0 }, 0);
    expect(ring).toEqual([{ q: 0, r: 0 }]);
  });
  it("returns 6 hexes for radius 1", () => {
    const ring = hexRing({ q: 0, r: 0 }, 1);
    expect(ring).toHaveLength(6);
  });
});

describe("hexesInRadius", () => {
  it("returns 1 hex for radius 0", () => {
    const hexes = hexesInRadius({ q: 0, r: 0 }, 0);
    expect(hexes).toHaveLength(1);
  });
  it("returns 7 hexes for radius 1", () => {
    const hexes = hexesInRadius({ q: 0, r: 0 }, 1);
    expect(hexes).toHaveLength(7);
  });
  it("returns 19 hexes for radius 2", () => {
    const hexes = hexesInRadius({ q: 0, r: 0 }, 2);
    expect(hexes).toHaveLength(19);
  });
});
