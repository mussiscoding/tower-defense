import type { Enemy, SweepData, DamageNumber } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import type { ElementData, MageProgress } from "../../types/GameState";
import { GAME_TIMING } from "../../constants/gameTiming";
import { createDamageNumber } from "./uiUtils";
import { grantElementXP } from "./mutations";
import { isVerticalSweep, sweepFront, sweepLaneAt } from "./sweepFront";

// How long a shove lasts; the push distance is spread over it.
export const SWEEP_PUSH_MS = 250;

// Enemies each sweep has already reached (transient, not saved)
const sweepHits = new Map<string, Set<string>>();

/** Call on game reset to prevent stale tracking entries. */
export const resetSweepTracking = () => {
  sweepHits.clear();
};

/**
 * Move each sweep's front across the field (Gust, Rolling Boulder, Snowball, Phoenix): every enemy
 * it reaches — within its lane, if it has one — takes its damage once and gets
 * its effects. Mutates enemies.
 */
export const processSweeps = (
  sweeps: SweepData[],
  enemies: Enemy[],
  elements: Record<ElementType, ElementData>,
  currentTime: number,
  mageProgress?: Record<ElementType, MageProgress>,
): { activeSweeps: SweepData[]; damageNumbers: DamageNumber[] } => {
  const damageNumbers: DamageNumber[] = [];
  const activeSweeps: SweepData[] = [];

  for (const sweep of sweeps) {
    if (currentTime > sweep.startTime + sweep.duration) {
      sweepHits.delete(sweep.id);
      continue;
    }
    activeSweeps.push(sweep);
    if (currentTime < sweep.startTime) continue;

    let hit = sweepHits.get(sweep.id);
    if (!hit) sweepHits.set(sweep.id, (hit = new Set()));
    const lane = sweep.lane && sweepLaneAt(sweep.lane, (currentTime - sweep.startTime) / sweep.duration);
    // A lane's leading edge is its radius ahead of the centre.
    const direction = sweep.direction ?? "right";
    const vertical = isVerticalSweep(direction);
    const dir = direction === "left" || direction === "up" ? -1 : 1;
    const front = sweepFront(sweep.startTime, sweep.duration, currentTime, direction) + dir * (lane?.radius ?? 0);

    for (const enemy of enemies) {
      const pos = vertical ? enemy.y + 15 : enemy.x + 10;
      if (enemy.health <= 0 || hit.has(enemy.id) || (pos - front) * dir > 0) continue;
      if (lane && Math.abs(enemy.y + 15 - lane.y) > lane.radius) continue;
      hit.add(enemy.id);
      enemy.health = Math.max(0, enemy.health - sweep.damage);
      if (sweep.pushDistance && !enemy.madness) {
        enemy.knockback = {
          until: currentTime + SWEEP_PUSH_MS,
          speed: sweep.pushDistance / (SWEEP_PUSH_MS / GAME_TIMING.TICK_MS),
        };
      }
      if (sweep.stunMs) enemy.stunUntil = Math.max(enemy.stunUntil ?? 0, currentTime + sweep.stunMs);
      if (sweep.slow) {
        enemy.slowEffect = Math.max(enemy.slowEffect || 0, sweep.slow.effect);
        enemy.slowEndTime = Math.max(enemy.slowEndTime || 0, currentTime + sweep.slow.ms);
      }
      damageNumbers.push(createDamageNumber(sweep.damage, enemy.x + 10, enemy.y - 10, sweep.element, currentTime));
      grantElementXP(elements, sweep.element, sweep.damage, mageProgress?.[sweep.element]);
    }
  }

  return { activeSweeps, damageNumbers };
};
