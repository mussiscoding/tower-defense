/**
 * Shared damage batching logic for zone-based effects (AOE zones, snow banks, tornados).
 *
 * Instead of showing a damage number every 50ms tick, zones accumulate damage per enemy
 * and flush it as a single combined number every FLUSH_INTERVAL ticks (250ms).
 */

import type { Enemy, DamageNumber } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import type { ElementData, MageProgress } from "../../types/GameState";
import { createDamageNumber } from "./uiUtils";
import { grantElementXP } from "./mutations";

export const FLUSH_INTERVAL = 5; // Flush every 5 ticks (250ms)

export interface DamageFlushState {
  accumulatedDamage: Map<string, number>;
  ticksSinceFlush: number;
}

/**
 * Flush accumulated damage: emit damage numbers and grant XP.
 * Call this once per tick per zone. It increments the tick counter
 * and only emits on the flush boundary.
 */
export const flushAccumulatedDamage = (
  state: DamageFlushState,
  enemies: Enemy[],
  elementType: ElementType,
  elements: Record<ElementType, ElementData>,
  currentTime: number,
  damageNumbers: DamageNumber[],
  mageProgress?: MageProgress
): void => {
  state.ticksSinceFlush++;
  if (state.ticksSinceFlush < FLUSH_INTERVAL) return;

  state.ticksSinceFlush = 0;
  for (const [enemyId, accumulated] of state.accumulatedDamage) {
    const enemy = enemies.find((e) => e.id === enemyId);
    if (enemy && accumulated > 0) {
      damageNumbers.push(
        createDamageNumber(accumulated, enemy.x + 10, enemy.y - 10, elementType, currentTime)
      );
      grantElementXP(elements, elementType, accumulated, mageProgress);
    }
  }
  state.accumulatedDamage.clear();
};
