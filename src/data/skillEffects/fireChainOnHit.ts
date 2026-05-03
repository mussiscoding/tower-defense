import type { Enemy, SkillContext } from "../../types/GameState";
import { createArrow } from "../../utils/gameLogic/arrow";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";
import { getActiveSkillsForElement } from "../../utils/skillUtils";

export const fireChainOnHit = (
  enemy: Enemy,
  damage: number,
  context: SkillContext
) => {
  // 50% chance to bounce
  if (Math.random() >= 0.5) return;

  // If flame burst is purchased, 20% chance to cone instead of bounce
  const hasFlameBurst = (context.purchases["fire_flame_burst"] || 0) > 0;
  if (hasFlameBurst && Math.random() < 0.2) {
    flameBurst(enemy, damage, context);
    return;
  }

  // Check if chain bounces can chain again (fire_chain_recursive skill)
  const canChainAgain = (context.purchases["fire_chain_recursive"] || 0) > 0;

  bounce(enemy, damage, context, canChainAgain);
};

const bounce = (enemy: Enemy, damage: number, context: SkillContext, canChainAgain: boolean) => {
  const bounceRadius = calculateSkillValue(
    SKILL_BASE_VALUES.FIRE_CHAIN_RADIUS,
    "fire_chain_radius_upgrade",
    context.purchases
  );

  // Find nearest enemy using squared distance (skip sqrt)
  const radiusSq = bounceRadius * bounceRadius;
  let nearestEnemy: Enemy | null = null;
  let nearestDistSq = Infinity;

  for (const e of context.enemies) {
    if (e.id === enemy.id || e.health <= 0) continue;
    // Skip enemies predicted to die from in-flight arrows
    const predictedDmg = context.predictedArrowDamage.get(e.id) || 0;
    if (e.health - predictedDmg <= 0) continue;
    const dx = e.x - enemy.x;
    const dy = e.y - enemy.y;
    const distSq = dx * dx + dy * dy;
    if (distSq <= radiusSq && distSq < nearestDistSq) {
      nearestDistSq = distSq;
      nearestEnemy = e;
    }
  }

  if (nearestEnemy) {
    // Attach all fire onHit skills to bounce arrows (e.g. percentage damage)
    // Exclude fire_chain unless canChainAgain to prevent infinite loops
    const onHitEffects = getActiveSkillsForElement("fire", context.purchases, "attack_modifier")
      .filter((s) => s.onHit && (s.id !== "fire_chain" || canChainAgain));

    const arrow = createArrow(
      enemy.x + 10,
      enemy.y + 15,
      nearestEnemy.x + 10,
      nearestEnemy.y + 15,
      Date.now(),
      "fire",
      nearestEnemy.id,
      onHitEffects
    );
    arrow.damageOverride = damage; // Full damage on bounce
    context.arrows.push(arrow);

    // Update predicted damage
    const current = context.predictedArrowDamage.get(nearestEnemy.id) || 0;
    context.predictedArrowDamage.set(nearestEnemy.id, current + damage);
  }
};

const flameBurst = (enemy: Enemy, damage: number, context: SkillContext) => {
  const range = SKILL_BASE_VALUES.FIRE_FLAME_BURST_RANGE;
  const rangeSq = range * range;
  const halfCone = Math.PI / 6; // 30 degrees each side = 60 total
  const now = Date.now();

  for (const e of context.enemies) {
    if (e.id === enemy.id || e.health <= 0) continue;

    const dx = e.x - enemy.x;
    const dy = e.y - enemy.y;
    const distSq = dx * dx + dy * dy;

    if (distSq > rangeSq || distSq === 0) continue;

    const angle = Math.atan2(dy, dx);
    if (Math.abs(angle) <= halfCone) {
      e.health = Math.max(0, e.health - damage);

      context.bonusDamage.push({
        amount: damage,
        x: e.x + (Math.random() - 0.5) * 20,
        y: e.y - 10,
        elementType: "fire",
      });
    }
  }

  context.coneEffects.push({
    id: `cone_${now}_${Math.random().toString(36).substr(2, 9)}`,
    originX: enemy.x + 10,
    originY: enemy.y + 15,
    direction: 0,
    range,
    spreadAngle: Math.PI / 3,
    startTime: now,
    duration: 400,
  });
};
