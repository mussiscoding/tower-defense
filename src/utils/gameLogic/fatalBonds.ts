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
import { FLUSH_INTERVAL } from "./damageFlush";
import { GAME_TIMING } from "../../constants/gameTiming";
import { hurt } from "./damageLedger";

// Shared damage is batched per enemy into one number every flush interval (like
// zone damage), or else a bonded enemy in a Firestorm sprays a number every tick.
const NUMBER_INTERVAL_MS = FLUSH_INTERVAL * GAME_TIMING.TICK_MS;
const pendingShared = new Map<string, number>(); // enemy id -> shared damage not yet shown
const lastShown = new Map<string, number>(); // enemy id -> when its last number appeared

/** Call on game reset to prevent stale tracking entries. */
export const resetFatalBondsTracking = () => {
  pendingShared.clear();
  lastShown.clear();
};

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

  // What each bonded enemy took this tick, all measured before any of it is
  // shared, so shared damage is never shared again (it used to cascade round
  // the group within a tick).
  const taken: { sourceId: string; source?: Enemy; bondGroupId: string; damageTaken: number }[] = [];
  for (const [sourceId, { health: previousHealth, bondGroupId }] of healthSnapshot) {
    // Arrow kills are removed from the list mid-tick, so a missing source died this tick
    const source = liveById.get(sourceId);
    taken.push({ sourceId, source, bondGroupId, damageTaken: previousHealth - (source?.health ?? 0) });
  }

  for (const { sourceId, source, bondGroupId, damageTaken } of taken) {
    const group = bondGroups.get(bondGroupId);
    if (!group) continue;
    if (damageTaken <= 0) continue;

    const sharedDamage = Math.floor(damageTaken * SKILL_BASE_VALUES.FIRE_FATAL_BONDS_SHARE_PERCENT);
    if (sharedDamage <= 0) continue;

    for (const target of group) {
      if (target.id === sourceId) continue;
      if (target.health <= 0) continue;

      hurt(target, sharedDamage, "fire_fatal_bonds", currentTime);
      target.bondFlashUntil = currentTime + SKILL_BASE_VALUES.FIRE_FATAL_BONDS_FLASH_DURATION;
      totalBondDamage += sharedDamage;
      pendingShared.set(target.id, (pendingShared.get(target.id) ?? 0) + sharedDamage);
    }

    if (source) source.bondFlashUntil = currentTime + SKILL_BASE_VALUES.FIRE_FATAL_BONDS_FLASH_DURATION;
  }

  // Show each enemy's batched shared damage once the interval has passed, or
  // straight away if it just died; forget enemies that are gone.
  for (const [id, amount] of pendingShared) {
    const enemy = liveById.get(id);
    if (!enemy) {
      pendingShared.delete(id);
      lastShown.delete(id);
      continue;
    }
    if (enemy.health > 0 && currentTime - (lastShown.get(id) ?? 0) < NUMBER_INTERVAL_MS) continue;
    damageNumbers.push(createDamageNumber(amount, enemy.x + 10, enemy.y - 10, "fire", currentTime, false));
    pendingShared.delete(id);
    lastShown.set(id, currentTime);
  }
  for (const id of lastShown.keys()) if (!liveById.has(id)) lastShown.delete(id);

  // Grant fire XP for all bond damage dealt
  if (totalBondDamage > 0) {
    grantElementXP(elements, "fire", totalBondDamage, mageProgress?.fire);
  }

  return damageNumbers;
};
