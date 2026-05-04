import type { Enemy, SnowBankData, DamageNumber } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import type { ElementData, MageProgress } from "../../types/GameState";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { createDamageNumber } from "./uiUtils";
import { grantElementXP } from "./mutations";

const FLUSH_INTERVAL = 5; // Flush accumulated damage every 5 ticks (250ms)
const GROW_DURATION = 1000; // 1s to extend from top to bottom
const SHRINK_DURATION = 1000; // 1s to disappear from top to bottom

interface SnowBankProcessing {
  accumulatedDamage: Map<string, number>;
  ticksSinceFlush: number;
}

// Module-level tracking for damage batching (transient, not saved)
const snowBankTracking = new Map<string, SnowBankProcessing>();

/** Call on game reset to prevent stale tracking entries. */
export const resetSnowBankTracking = () => {
  snowBankTracking.clear();
};

/**
 * Get the current Y extent of a snow bank based on elapsed time.
 * First 1s: grows from top (0) downward. Last 1s: disappears from top downward.
 */
export const getSnowBankYExtent = (
  snowBank: SnowBankData,
  currentTime: number
): { top: number; bottom: number } => {
  const elapsed = currentTime - snowBank.startTime;
  const remaining = snowBank.duration - elapsed;
  const height = GAME_DIMENSIONS.HEIGHT;

  if (elapsed < GROW_DURATION) {
    const progress = elapsed / GROW_DURATION;
    return { top: 0, bottom: progress * height };
  } else if (remaining < SHRINK_DURATION) {
    const progress = 1 - remaining / SHRINK_DURATION;
    return { top: progress * height, bottom: height };
  }
  return { top: 0, bottom: height };
};

/**
 * Process all active snow banks: apply slow + damage to enemies inside.
 * Mutates enemies in place. Returns filtered active banks and damage numbers.
 */
export const processSnowBanks = (
  snowBanks: SnowBankData[],
  enemies: Enemy[],
  elements: Record<ElementType, ElementData>,
  currentTime: number,
  mageProgress?: Record<ElementType, MageProgress>
): { activeSnowBanks: SnowBankData[]; damageNumbers: DamageNumber[] } => {
  const damageNumbers: DamageNumber[] = [];

  // Max 1 snow bank — find the newest non-expired one without allocating
  let bank: SnowBankData | null = null;
  for (let i = snowBanks.length - 1; i >= 0; i--) {
    if (currentTime < snowBanks[i].startTime + snowBanks[i].duration) {
      bank = snowBanks[i];
      break;
    }
  }

  // Clean up tracking for any banks no longer active
  if (snowBankTracking.size > 0) {
    for (const [id] of snowBankTracking) {
      if (id !== bank?.id) {
        snowBankTracking.delete(id);
      }
    }
  }

  if (!bank) return { activeSnowBanks: [], damageNumbers };

  // Get or create tracking for this bank
  if (!snowBankTracking.has(bank.id)) {
    snowBankTracking.set(bank.id, {
      accumulatedDamage: new Map(),
      ticksSinceFlush: 0,
    });
  }
  const tracking = snowBankTracking.get(bank.id)!;

  const halfWidth = bank.width / 2;
  const { top, bottom } = getSnowBankYExtent(bank, currentTime);

  for (const enemy of enemies) {
    if (enemy.health <= 0) continue;
    const enemyX = enemy.x + 10;
    const enemyY = enemy.y + 15;
    if (enemyX >= bank.x - halfWidth && enemyX <= bank.x + halfWidth && enemyY >= top && enemyY <= bottom) {
      enemy.slowEffect = Math.max(enemy.slowEffect || 0, bank.slowEffect);
      enemy.slowEndTime = Math.max(enemy.slowEndTime || 0, currentTime + 200);
      enemy.health = Math.max(0, enemy.health - bank.damagePerTick);
      const accumulated = (tracking.accumulatedDamage.get(enemy.id) || 0) + bank.damagePerTick;
      tracking.accumulatedDamage.set(enemy.id, accumulated);
    }
  }

  // Flush accumulated damage numbers periodically
  tracking.ticksSinceFlush++;
  if (tracking.ticksSinceFlush >= FLUSH_INTERVAL) {
    tracking.ticksSinceFlush = 0;
    for (const [enemyId, accumulated] of tracking.accumulatedDamage) {
      const enemy = enemies.find((e) => e.id === enemyId);
      if (enemy && accumulated > 0) {
        damageNumbers.push(
          createDamageNumber(accumulated, enemy.x + 10, enemy.y - 10, "ice", currentTime)
        );
        grantElementXP(elements, "ice", accumulated, mageProgress?.ice);
      }
    }
    tracking.accumulatedDamage.clear();
  }

  return { activeSnowBanks: [bank], damageNumbers };
};
