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

  // Enforce bounce limit: base 1 + upgrades
  const currentBounceCount = context.sourceArrowBounceCount || 0;
  const maxBounces = calculateSkillValue(SKILL_BASE_VALUES.FIRE_CHAIN_MAX_BOUNCES, "fire_chain_bounce_upgrade", context.purchases);
  if (currentBounceCount >= maxBounces) return;

  // If flame burst is purchased, 20% chance to cone instead of bounce
  const hasFlameBurst = (context.purchases["fire_flame_burst"] || 0) > 0;
  if (hasFlameBurst && Math.random() < 0.2) {
    flameBurst(enemy, damage, context);
    return;
  }

  bounce(enemy, damage, context, currentBounceCount);
};

const bounce = (enemy: Enemy, damage: number, context: SkillContext, currentBounceCount: number) => {
  const bounceRadius = SKILL_BASE_VALUES.FIRE_CHAIN_RADIUS;
  const radiusSq = bounceRadius * bounceRadius;

  // Chain Reaction: bounce to multiple targets instead of 1
  const hasChainReaction = (context.purchases["fire_chain_reaction"] || 0) > 0;
  const splitTargets = hasChainReaction
    ? calculateSkillValue(SKILL_BASE_VALUES.FIRE_CHAIN_SPLIT_TARGETS, "fire_chain_split_upgrade", context.purchases)
    : 1;

  // Find targets within radius
  let targets: Enemy[];
  if (splitTargets === 1) {
    // O(n) single nearest — fast path for no Chain Reaction
    let nearest: Enemy | null = null;
    let nearestDistSq = Infinity;
    for (const e of context.enemies) {
      if (e.id === enemy.id || e.health <= 0) continue;
      const predictedDmg = context.predictedArrowDamage.get(e.id) || 0;
      if (e.health - predictedDmg <= 0) continue;
      const dx = e.x - enemy.x;
      const dy = e.y - enemy.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= radiusSq && distSq < nearestDistSq) {
        nearestDistSq = distSq;
        nearest = e;
      }
    }
    targets = nearest ? [nearest] : [];
  } else {
    // Collect all candidates, sort, take N nearest
    const candidates: { enemy: Enemy; distSq: number }[] = [];
    for (const e of context.enemies) {
      if (e.id === enemy.id || e.health <= 0) continue;
      const predictedDmg = context.predictedArrowDamage.get(e.id) || 0;
      if (e.health - predictedDmg <= 0) continue;
      const dx = e.x - enemy.x;
      const dy = e.y - enemy.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= radiusSq) {
        candidates.push({ enemy: e, distSq });
      }
    }
    candidates.sort((a, b) => a.distSq - b.distSq);
    targets = candidates.slice(0, splitTargets).map((c) => c.enemy);
  }

  if (targets.length === 0) return;

  const onHitEffects = getActiveSkillsForElement("fire", context.purchases, "attack_modifier")
    .filter((s) => s.onHit);
  const now = Date.now();

  for (const t of targets) {
    const arrow = createArrow(
      enemy.x + 10,
      enemy.y + 15,
      t.x + 10,
      t.y + 15,
      now,
      "fire",
      t.id,
      onHitEffects
    );
    arrow.damageOverride = damage;
    arrow.bounceCount = currentBounceCount + 1;
    context.arrows.push(arrow);

    const current = context.predictedArrowDamage.get(t.id) || 0;
    context.predictedArrowDamage.set(t.id, current + damage);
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
