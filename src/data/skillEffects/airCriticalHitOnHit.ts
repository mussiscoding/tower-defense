import type { Enemy, SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";
import { fireMadnessArrows } from "./airMadnessOnAttack";

export const airCriticalHitOnHit = (
  enemy: Enemy,
  damage: number,
  context: SkillContext
) => {
  // Calculate critical hit chance using centralized skill value calculator
  const criticalHitChance = SKILL_BASE_VALUES.AIR_CRITICAL_HIT_CHANCE;

  // Check if this hit is a critical hit
  const randomValue = Math.random() * 100;
  if (randomValue <= criticalHitChance) {
    const damageMultiplier = calculateSkillValue(
      SKILL_BASE_VALUES.AIR_CRITICAL_HIT_MULTIPLIER,
      "air_critical_hit_damage_upgrade",
      context.purchases
    );

    const criticalDamage = Math.floor(damage * damageMultiplier);
    const additionalDamage = criticalDamage - damage;

    if (additionalDamage > 0) {
      enemy.health = Math.max(0, enemy.health - additionalDamage);

      context.bonusDamage.push({
        amount: criticalDamage,
        x: enemy.x + 20,
        y: enemy.y - 10,
        elementType: "air",
      });

      if (context.achievementEvents) {
        context.achievementEvents.criticalHitCount++;
      }

      // Increment madness stacks if Madness is purchased
      if (context.purchases["air_madness"] && context.sourceDefenderId && context.defenders) {
        const defender = context.defenders.find((d) => d.id === context.sourceDefenderId);
        if (defender) {
          defender.madnessStacks = (defender.madnessStacks || 0) + 1;

          if (defender.madnessStacks >= SKILL_BASE_VALUES.AIR_MADNESS_STACKS) {
            defender.madnessStacks = 0;
            fireMadnessArrows(defender, context);
          }
        }
      }
    }
  }
};
