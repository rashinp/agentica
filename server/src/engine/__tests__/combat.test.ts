import { describe, it, expect } from "vitest";
import { calculateCombatStrength, resolveSiegeTick } from "../combat";
import type { TerrainModifiers } from "../combat";

describe("calculateCombatStrength", () => {
  const baseMods: TerrainModifiers = {
    elevation: 1,
    terrain: "grass",
    hasWall: false,
    hasBarracks: false,
  };

  it("base strength equals troop count with no modifiers", () => {
    expect(calculateCombatStrength(10, baseMods)).toBe(10);
    expect(calculateCombatStrength(5, baseMods)).toBe(5);
    expect(calculateCombatStrength(1, baseMods)).toBe(1);
  });

  it("wall doubles strength", () => {
    const mods: TerrainModifiers = { ...baseMods, hasWall: true };
    expect(calculateCombatStrength(10, mods)).toBe(20);
  });

  it("forest adds 30% strength", () => {
    const mods: TerrainModifiers = { ...baseMods, terrain: "forest" };
    expect(calculateCombatStrength(10, mods)).toBe(13);
  });

  it("barracks adds 15% strength", () => {
    const mods: TerrainModifiers = { ...baseMods, hasBarracks: true };
    expect(calculateCombatStrength(10, mods)).toBe(11); // floor(10 * 1.15) = 11
  });

  it("elevation advantage adds 20% per level", () => {
    const mods: TerrainModifiers = { ...baseMods, elevation: 3 };
    // Defender at elevation 3, attacker at elevation 1: diff = 2, bonus = 1 + 2*0.2 = 1.4
    expect(calculateCombatStrength(10, mods, 1)).toBe(14);
  });

  it("no elevation bonus when attacker is at same or higher elevation", () => {
    const mods: TerrainModifiers = { ...baseMods, elevation: 2 };
    expect(calculateCombatStrength(10, mods, 2)).toBe(10);
    expect(calculateCombatStrength(10, mods, 3)).toBe(10);
  });

  it("modifiers stack multiplicatively", () => {
    const mods: TerrainModifiers = {
      elevation: 3,
      terrain: "forest",
      hasWall: true,
      hasBarracks: true,
    };
    // 10 * 2 (wall) * 1.3 (forest) * 1.15 (barracks) * 1.4 (elevation diff=2)
    // = 10 * 2 * 1.3 * 1.15 * 1.4 = 41.86 -> floor = 41
    const result = calculateCombatStrength(10, mods, 1);
    expect(result).toBe(41);
  });
});

describe("resolveSiegeTick", () => {
  it("stronger attacker causes more defender losses", () => {
    // Attacker strength 20 vs defender strength 5
    const result = resolveSiegeTick(20, 5, 10, 5);
    expect(result.defenderLosses).toBeGreaterThan(result.attackerLosses);
  });

  it("equal strength means both lose troops", () => {
    const result = resolveSiegeTick(10, 10, 5, 5);
    expect(result.attackerLosses).toBeGreaterThanOrEqual(1);
    expect(result.defenderLosses).toBeGreaterThanOrEqual(1);
  });

  it("bridge penalty increases attacker losses", () => {
    // Without bridge
    const noBridge = resolveSiegeTick(10, 10, 5, 5, false);
    // With bridge (attacker effectiveness reduced by 25%)
    const withBridge = resolveSiegeTick(10, 10, 5, 5, true);
    // Bridge reduces attacker effective strength, so attacker takes more losses (or equal)
    // and defender takes fewer losses (or equal)
    expect(withBridge.attackerLosses).toBeGreaterThanOrEqual(noBridge.attackerLosses);
    expect(withBridge.defenderLosses).toBeLessThanOrEqual(noBridge.defenderLosses);
  });

  it("returns zero losses when both strengths are zero", () => {
    const result = resolveSiegeTick(0, 0, 5, 5);
    expect(result.attackerLosses).toBe(0);
    expect(result.defenderLosses).toBe(0);
  });

  it("losses are capped at troop count (max 3)", () => {
    const result = resolveSiegeTick(100, 1, 10, 10);
    // defenderLosses capped by min(defenderTroops, 3) = 3
    expect(result.defenderLosses).toBeLessThanOrEqual(3);
    expect(result.attackerLosses).toBeLessThanOrEqual(3);
  });

  it("minimum loss is 1 when total strength > 0", () => {
    const result = resolveSiegeTick(100, 1, 5, 5);
    expect(result.attackerLosses).toBeGreaterThanOrEqual(1);
    expect(result.defenderLosses).toBeGreaterThanOrEqual(1);
  });
});
