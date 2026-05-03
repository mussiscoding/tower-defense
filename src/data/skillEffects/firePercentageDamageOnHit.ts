import type { Enemy, SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";

export const firePercentageDamageOnHit = (
  enemy: Enemy,
  damage: number,
  context: SkillContext
) => {
  const totalPercent = calculateSkillValue(
    SKILL_BASE_VALUES.FIRE_PERCENTAGE_DAMAGE,
    "fire_percentage_damage_upgrade",
    context.purchases
  );

  const originalHealth = enemy.health + damage;
  const percentageDamage = Math.floor(originalHealth * (totalPercent / 100));

  const additionalDamage = Math.max(0, percentageDamage - damage);
  if (additionalDamage > 0) {
    enemy.health = Math.max(0, enemy.health - additionalDamage);
  }
};
