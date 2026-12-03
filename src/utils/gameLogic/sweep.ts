import type { Enemy, SweepData, DamageNumber } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import type { ElementData, MageProgress } from "../../types/GameState";
import { GAME_TIMING } from "../../constants/gameTiming";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { createDamageNumber } from "./uiUtils";
import { grantElementXP } from "./mutations";
import { isVerticalSweep, sweepFront, sweepLaneAt } from "./sweepFront";
import { hurt } from "./damageLedger";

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
      if (sweep.carry) {
        if (!enemy.madness && !enemy.airborne && !enemy.carried) {
          // Mostly on the front and the rim, so you can see them; a few round the back.
          enemy.carried = { sweepId: sweep.id, angle: Math.random() * Math.PI * 2, z: Math.random() * 1.35 - 0.35, radius: lane?.radius ?? 0, ...sweep.carry };
          enemy.knockback = undefined;
        }
        continue;
      }
      hurt(enemy, sweep.damage, sweep.source, currentTime);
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

  // Carried enemies ride at the ball's centre; when their sweep is over they tumble out around it.
  const live = new Map(activeSweeps.map((s) => [s.id, s]));
  for (const enemy of enemies) {
    if (!enemy.carried) continue;
    const sweep = live.get(enemy.carried.sweepId);
    if (sweep && currentTime <= sweep.startTime + sweep.duration) {
      const p = (currentTime - sweep.startTime) / sweep.duration;
      const lane = sweep.lane ? sweepLaneAt(sweep.lane, p) : { y: enemy.y + 15, radius: 0 };
      enemy.x = sweepFront(sweep.startTime, sweep.duration, currentTime) - 10;
      enemy.y = lane.y - 15;
      enemy.carried.radius = lane.radius;
      continue;
    }
    const { angle, radius, burstDamage, stunMs } = enemy.carried;
    enemy.carried = undefined;
    // Spread over where the ball was, kept on the field (the ball ends half off the edge).
    const cx = Math.min(enemy.x, GAME_DIMENSIONS.WIDTH - 30 - radius);
    enemy.x = Math.min(GAME_DIMENSIONS.WIDTH - 30, cx + Math.cos(angle) * radius * 0.8);
    enemy.y = Math.max(0, Math.min(GAME_DIMENSIONS.HEIGHT - 30, enemy.y + Math.sin(angle) * radius * 0.8));
    hurt(enemy, burstDamage, "ice_snowball", currentTime);
    enemy.stunUntil = Math.max(enemy.stunUntil ?? 0, currentTime + stunMs);
    damageNumbers.push(createDamageNumber(burstDamage, enemy.x + 10, enemy.y - 10, "ice", currentTime));
    grantElementXP(elements, "ice", burstDamage, mageProgress?.ice);
  }

  return { activeSweeps, damageNumbers };
};
