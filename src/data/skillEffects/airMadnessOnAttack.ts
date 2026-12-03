import type { Defender, Enemy, Skill, SkillContext } from "../../types/GameState";
import { calculatePredictedEnemyPosition } from "../../utils/gameLogic/uiUtils";
import { createArrow } from "../../utils/gameLogic/arrow";
import { hurt } from "../../utils/gameLogic/damageLedger";

const MADNESS_ARROWS = 6;
const MADNESS_SPEED = 5; // pixels per tick (fast charge)

const madnessOnHit = (
  enemy: Enemy,
  _damage: number,
  context: SkillContext
) => {
  // Don't madden an already-maddened enemy
  if (enemy.madness) return;

  // Find nearest other enemy to charge toward
  const others = context.enemies.filter(
    (e) => e.id !== enemy.id && e.health > 0 && !e.madness
  );
  if (others.length === 0) {
    // No target — just kill the maddened enemy
    hurt(enemy, enemy.health, "air_madness");
    return;
  }

  const nearest = others.reduce((best, e) => {
    const distA = (best.x - enemy.x) ** 2 + (best.y - enemy.y) ** 2;
    const distB = (e.x - enemy.x) ** 2 + (e.y - enemy.y) ** 2;
    return distB < distA ? e : best;
  });

  enemy.madness = {
    targetEnemyId: nearest.id,
    speed: MADNESS_SPEED,
  };
};

const madnessHitEffect: Skill = {
  id: "air_madness_hit",
  name: "Madness",
  description: "",
  cost: 0,
  unlockRequirements: {},
  icon: "",
  category: "attack_modifier",
  onHit: madnessOnHit,
};

/**
 * Fires 6 purple arrows from the given defender at random enemies.
 * Called when madness stacks reach threshold.
 */
export const fireMadnessArrows = (
  defender: Defender,
  context: SkillContext
) => {
  const currentTime = Date.now();
  const alive = context.enemies.filter((e) => e.health > 0 && !e.madness);
  if (alive.length === 0) return;

  // Pick up to 6 random targets (spread across the wave, not clustered at front)
  const shuffled = [...alive].sort(() => Math.random() - 0.5);
  const targets = shuffled.slice(0, MADNESS_ARROWS);

  for (const target of targets) {
    const predictedPosition = calculatePredictedEnemyPosition(defender, target);

    const arrow = createArrow(
      defender.x + 20,
      defender.y + 20,
      predictedPosition.x,
      predictedPosition.y,
      currentTime,
      defender.type,
      target.id,
      [madnessHitEffect],
    );
    arrow.source = "air_madness";
    arrow.projectile = "madness";
    arrow.damageOverride = 0; // Madness arrows deal no direct damage
    arrow.sourceDefenderId = defender.id;

    context.arrows.push(arrow);
  }
};
