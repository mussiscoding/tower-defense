import type { Arrow, Enemy, FlowerData } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../../data/allSkills";
import { createArrow } from "./arrow";

// Match the enemy-center offset used by every other proximity check
// (landMine.ts, aoeZone.ts, snowBank.ts, tornado.ts, targeting.ts).
const ENEMY_CENTER_X = 10;
const ENEMY_CENTER_Y = 15;

export const processFlowers = (
  flowers: FlowerData[],
  enemies: Enemy[],
  currentTime: number,
  maxAttacks: number,
): { flowers: FlowerData[]; newArrows: Arrow[] } => {
  if (flowers.length === 0) return { flowers, newArrows: [] };

  const rangeSq = SKILL_BASE_VALUES.CORPSE_BLOOM_RANGE ** 2;
  const cooldown = SKILL_BASE_VALUES.CORPSE_BLOOM_COOLDOWN_MS;
  const windup = SKILL_BASE_VALUES.CORPSE_BLOOM_WINDUP_MS;
  const shootAnim = SKILL_BASE_VALUES.CORPSE_BLOOM_SHOOT_ANIM_MS;
  const totalAttackAnim = windup + shootAnim;
  const spawnMs = SKILL_BASE_VALUES.CORPSE_BLOOM_SPAWN_MS;
  const wiltMs = SKILL_BASE_VALUES.CORPSE_BLOOM_WILT_MS;

  const newArrows: Arrow[] = [];
  const survivors: FlowerData[] = [];

  // Flowers only shoot forward — enemies to the left (dx < 0) are ignored.
  const findTarget = (fx: number, fy: number): Enemy | null => {
    let best: Enemy | null = null;
    let bestDistSq = rangeSq;
    for (const enemy of enemies) {
      if (enemy.health <= 0) continue;
      const dx = enemy.x + ENEMY_CENTER_X - fx;
      if (dx < 0) continue;
      const dy = enemy.y + ENEMY_CENTER_Y - fy;
      const distSq = dx * dx + dy * dy;
      if (distSq <= bestDistSq) {
        bestDistSq = distSq;
        best = enemy;
      }
    }
    return best;
  };

  for (const flower of flowers) {
    if (flower.wiltStartedAt !== undefined) {
      if (currentTime - flower.wiltStartedAt >= wiltMs) continue;
      survivors.push(flower);
      continue;
    }

    let firedThisTick = false;
    if (flower.attackStartedAt !== undefined) {
      const elapsed = currentTime - flower.attackStartedAt;
      const arrowAlreadyFired =
        flower.lastAttackAt !== undefined &&
        flower.lastAttackAt >= flower.attackStartedAt;

      if (!arrowAlreadyFired && elapsed >= windup) {
        const target = findTarget(flower.x, flower.y);
        if (target) {
          newArrows.push(
            { ...createArrow(flower.x, flower.y, target.x, target.y, currentTime, "earth", target.id), source: "earth_corpse_bloom" },
          );
        }
        flower.attacksFired += 1;
        flower.lastAttackAt = currentTime;
        firedThisTick = true;
      }

      if (elapsed >= totalAttackAnim) {
        flower.attackStartedAt = undefined;
      }
    }

    if (
      flower.attacksFired >= maxAttacks &&
      flower.attackStartedAt === undefined
    ) {
      flower.wiltStartedAt = currentTime;
      survivors.push(flower);
      continue;
    }

    const fullyRisen = currentTime - flower.spawnedAt >= spawnMs;
    if (
      fullyRisen &&
      !firedThisTick &&
      flower.attackStartedAt === undefined &&
      flower.attacksFired < maxAttacks
    ) {
      const cooldownReady =
        !flower.lastAttackAt || currentTime - flower.lastAttackAt >= cooldown;
      if (cooldownReady && findTarget(flower.x, flower.y)) {
        flower.attackStartedAt = currentTime;
      }
    }

    survivors.push(flower);
  }

  return { flowers: survivors, newArrows };
};
