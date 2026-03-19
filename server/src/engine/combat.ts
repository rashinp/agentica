export interface TerrainModifiers {
  elevation: number;
  terrain: string;
  hasWall: boolean;
  hasBarracks: boolean;
}

export function calculateCombatStrength(
  troops: number,
  mods: TerrainModifiers,
  attackerElevation?: number
): number {
  let strength = troops;
  if (mods.hasWall) strength *= 2;
  if (mods.terrain === "forest") strength *= 1.3;
  if (mods.hasBarracks) strength *= 1.15;
  if (attackerElevation !== undefined && mods.elevation > attackerElevation) {
    const elevDiff = mods.elevation - attackerElevation;
    strength *= 1 + elevDiff * 0.2;
  }
  return Math.floor(strength);
}

export function resolveSiegeTick(
  attackerStrength: number,
  defenderStrength: number,
  attackerTroops: number,
  defenderTroops: number,
  acrossBridge: boolean = false
): { attackerLosses: number; defenderLosses: number } {
  let effAttacker = attackerStrength;
  if (acrossBridge) effAttacker = Math.floor(effAttacker * 0.75);

  const total = effAttacker + defenderStrength;
  if (total === 0) return { attackerLosses: 0, defenderLosses: 0 };

  const attackerRatio = effAttacker / total;
  const defenderRatio = defenderStrength / total;

  // Each tick, max 3 troops can be lost per side, scaled by strength ratio
  const attackerLosses = Math.max(1, Math.ceil(defenderRatio * Math.min(attackerTroops, 3)));
  const defenderLosses = Math.max(1, Math.ceil(attackerRatio * Math.min(defenderTroops, 3)));

  return { attackerLosses, defenderLosses };
}
