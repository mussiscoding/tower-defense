import type { Arrow, Enemy, IceLensState } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import type { ElementData } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../../data/allSkills";
import { calculateSkillValue } from "../skills";
import { createArrow } from "./arrow";
import { GAME_DIMENSIONS, GAME_MECHANICS } from "../../constants/gameDimensions";

/**
 * While the Ice Lens is up, every projectile crossing it splits: the original
 * flies on to its target, and each extra shard is re-aimed from the crossing
 * point at a different enemy. Shards are full copies (same damage and on-hit
 * skills), so each is a real hit.
 */
export const processIceLens = (
  arrows: Arrow[],
  enemies: Enemy[],
  lens: IceLensState,
  predictedArrowDamage: Map<string, number>,
  elements: Record<ElementType, ElementData>,
  purchases: Record<string, number>,
  now: number,
): Arrow[] => {
  lens.flashes = lens.flashes.filter((f) => now - f.at < SKILL_BASE_VALUES.ICE_LENS_FLASH_MS);
  if (now >= lens.until) return arrows;

  const lensX = SKILL_BASE_VALUES.ICE_LENS_X;
  const shards = calculateSkillValue(SKILL_BASE_VALUES.ICE_LENS_SHARDS, "ice_lens_shards_upgrade", purchases);
  const out: Arrow[] = [];

  for (const arrow of arrows) {
    if (arrow.lensed || arrow.startX >= lensX || arrow.endX <= lensX) {
      out.push(arrow);
      continue;
    }
    const p = Math.min(1, (now - arrow.startTime) / arrow.duration);
    if (arrow.startX + (arrow.endX - arrow.startX) * p < lensX) {
      out.push(arrow);
      continue;
    }

    const t = (lensX - arrow.startX) / (arrow.endX - arrow.startX);
    const y = arrow.startY + (arrow.endY - arrow.startY) * t;
    out.push({ ...arrow, lensed: true });
    lens.flashes.push({ x: lensX, y, at: now });

    const damage = arrow.damageOverride ?? elements[arrow.elementType]?.baseStats.damage ?? 1;
    const taken = new Set(arrow.targetEnemyId ? [arrow.targetEnemyId] : []);
    for (let i = 1; i < shards; i++) {
      const target = pickShardTarget(enemies, taken, predictedArrowDamage, lensX);
      if (!target) break;
      taken.add(target.id);

      const distance = Math.hypot(target.x + 10 - lensX, target.y + 15 - y);
      const flightTime = (distance / GAME_MECHANICS.ARROW_SPEED) * 1000;
      const shard = createArrow(
        lensX,
        y,
        target.x - (target.speed * flightTime) / 50,
        target.y + 15,
        now,
        arrow.elementType,
        target.id,
        arrow.onHitEffects,
      );
      out.push({
        ...shard,
        sourceDefenderId: arrow.sourceDefenderId,
        damageOverride: arrow.damageOverride,
        bounceCount: arrow.bounceCount,
        projectile: arrow.projectile,
        source: arrow.source,
        lensed: true,
      });
      predictedArrowDamage.set(target.id, (predictedArrowDamage.get(target.id) ?? 0) + damage);
    }
  }
  return out;
};

/**
 * The enemy with the least already flying at it (nearest the castle on a tie), so
 * shards spread along the front rather than piling onto one enemy. Skips the
 * targets this projectile already has and anything already doomed.
 */
const pickShardTarget = (
  enemies: Enemy[],
  taken: Set<string>,
  predictedArrowDamage: Map<string, number>,
  lensX: number,
): Enemy | undefined => {
  let best: Enemy | undefined;
  let bestIncoming = Infinity;
  for (const e of enemies) {
    if (e.health <= 0 || taken.has(e.id) || e.x < lensX || e.x > GAME_DIMENSIONS.WIDTH) continue;
    const incoming = predictedArrowDamage.get(e.id) ?? 0;
    if (e.health - incoming <= 0) continue;
    if (incoming < bestIncoming || (incoming === bestIncoming && e.x < best!.x)) {
      best = e;
      bestIncoming = incoming;
    }
  }
  return best;
};
