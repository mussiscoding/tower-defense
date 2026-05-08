import type { Enemy, SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";

export const firePercentageDamageOnHit = (
  enemy: Enemy,
  damage: number,
  _context: SkillContext
) => {
  const totalPercent = SKILL_BASE_VALUES.FIRE_PERCENTAGE_DAMAGE;

  const originalHealth = enemy.health + damage;
  const percentageDamage = Math.floor(originalHealth * (totalPercent / 100));

  const additionalDamage = Math.max(0, percentageDamage - damage);
  if (additionalDamage > 0) {
    enemy.health = Math.max(0, enemy.health - additionalDamage);
  }
};
