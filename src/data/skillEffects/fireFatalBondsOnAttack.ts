import type { Defender, Enemy, Skill, SkillContext } from "../../types/GameState";
import { calculatePredictedEnemyPosition } from "../../utils/gameLogic/uiUtils";
import { createArrow } from "../../utils/gameLogic/arrow";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";

const fireFatalBondsOnHit = (
  enemy: Enemy,
  _damage: number,
  context: SkillContext
) => {
  if (enemy.bondGroupId) return;

  const groupSize = calculateSkillValue(
    SKILL_BASE_VALUES.FIRE_FATAL_BONDS_GROUP_SIZE,
    "fire_fatal_bonds_targets_upgrade",
    context.purchases
  );

  const targetCenterX = enemy.x + 10;
  const targetCenterY = enemy.y + 15;

  const unbondedAlive = context.enemies.filter(
    (e) => e.health > 0 && !e.bondGroupId && e.id !== enemy.id
  );

  const sorted = unbondedAlive
    .map((e) => ({
      enemy: e,
      dist:
        (e.x + 10 - targetCenterX) ** 2 +
        (e.y + 15 - targetCenterY) ** 2,
    }))
    .sort((a, b) => a.dist - b.dist);

  const toBond: Enemy[] = [enemy];
  for (const { enemy: e } of sorted) {
    if (toBond.length >= groupSize) break;
    toBond.push(e);
  }

  if (toBond.length < 2) return;

  const groupId = `bond_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  for (const e of toBond) {
    e.bondGroupId = groupId;
  }
};

// Minimal skill object to attach as an onHitEffect on the arrow
const bondHitEffect: Skill = {
  id: "fire_fatal_bonds_hit",
  name: "Fatal Bonds",
  description: "",
  cost: 0,
  unlockRequirements: {},
  icon: "",
  category: "attack_modifier",
  onHit: fireFatalBondsOnHit,
};

/**
 * onAttack: fires a skull projectile at the target.
 * The bonding happens when the arrow lands via the attached onHit effect.
 */
export const fireFatalBondsOnAttack = (
  defender: Defender,
  target: Enemy,
  context: SkillContext
) => {
  const predictedPosition = calculatePredictedEnemyPosition(defender, target);
  const currentTime = Date.now();

  const arrow = createArrow(
    defender.x + 20,
    defender.y + 20,
    predictedPosition.x,
    predictedPosition.y,
    currentTime,
    defender.type,
    target.id,
    [bondHitEffect],
  );
  arrow.source = "fire_fatal_bonds";
  arrow.projectile = "fatal_bonds";

  context.arrows.push(arrow);
};
