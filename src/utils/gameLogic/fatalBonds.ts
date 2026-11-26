/**
 * Fatal Bonds damage sharing.
 *
 * Called once per tick AFTER all other damage has been applied.
 * Compares current health to snapshotted health to find damage taken,
 * then shares 20% of that damage to all other bonded enemies in the group.
 *
 * Bond damage does NOT trigger further sharing (one level only).
 */

import type { Enemy, DamageNumber, ElementData, MageProgress } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import { createDamageNumber } from "./uiUtils";
import { grantElementXP } from "./mutations";
import { SKILL_BASE_VALUES } from "../../data/allSkills";

const groupBondedEnemies = (
  enemies: Enemy[]
): Map<string, Enemy[]> => {
  const groups = new Map<string, Enemy[]>();
  for (const enemy of enemies) {
    if (!enemy.bondGroupId) continue;
    let group = groups.get(enemy.bondGroupId);
    if (!group) {
      group = [];
      groups.set(enemy.bondGroupId, group);
    }
    group.push(enemy);
  }
  return groups;
};

export type BondSnapshot = Map<string, { health: number; bondGroupId: string }>;

/**
 * Snapshot the health of all bonded enemies at the start of the tick.
 */
export const snapshotBondedHealth = (
  enemies: Enemy[]
): BondSnapshot => {
  const snapshot: BondSnapshot = new Map();
  for (const enemy of enemies) {
    if (enemy.bondGroupId && enemy.health > 0) {
      snapshot.set(enemy.id, { health: enemy.health, bondGroupId: enemy.bondGroupId });
    }
  }
  return snapshot;
};

/**
 * Apply bond damage sharing. Call after all other damage processing.
 * Mutates enemy health in place.
 */
export const processFatalBonds = (
  enemies: Enemy[],
  healthSnapshot: BondSnapshot,
  currentTime: number,
  elements: Record<ElementType, ElementData>,
  mageProgress?: Record<ElementType, MageProgress>,
): DamageNumber[] => {
  const damageNumbers: DamageNumber[] = [];
  const bondGroups = groupBondedEnemies(enemies);
  let totalBondDamage = 0;

  const liveById = new Map(enemies.map((e) => [e.id, e]));

  for (const [sourceId, { health: previousHealth, bondGroupId }] of healthSnapshot) {
    const group = bondGroups.get(bondGroupId);
    if (!group) continue;

    // Arrow kills are removed from the list mid-tick, so a missing source died this tick
    const source = liveById.get(sourceId);
    const damageTaken = previousHealth - (source?.health ?? 0);
    if (damageTaken <= 0) continue;

    const sharedDamage = Math.floor(damageTaken * SKILL_BASE_VALUES.FIRE_FATAL_BONDS_SHARE_PERCENT);
    if (sharedDamage <= 0) continue;

    for (const target of group) {
      if (target.id === sourceId) continue;
      if (target.health <= 0) continue;

      target.health = Math.max(0, target.health - sharedDamage);
      target.bondFlashUntil = currentTime + SKILL_BASE_VALUES.FIRE_FATAL_BONDS_FLASH_DURATION;
      totalBondDamage += sharedDamage;

      damageNumbers.push(
        createDamageNumber(
          sharedDamage,
          target.x + 10,
          target.y - 10,
          "fire",
          currentTime,
          false
        )
      );
    }

    if (source) source.bondFlashUntil = currentTime + SKILL_BASE_VALUES.FIRE_FATAL_BONDS_FLASH_DURATION;
  }

  // Grant fire XP for all bond damage dealt
  if (totalBondDamage > 0) {
    grantElementXP(elements, "fire", totalBondDamage, mageProgress?.fire);
  }

  return damageNumbers;
};
