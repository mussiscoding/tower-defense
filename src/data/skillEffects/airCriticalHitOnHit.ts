import type { Enemy, SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";
import { fireMadnessArrows } from "./airMadnessOnAttack";
import { createSkillVisual } from "../../utils/gameLogic/arrow";
import { hurt } from "../../utils/gameLogic/damageLedger";

/** Wind Blade: a crit that leaves the enemy at or below the threshold cuts it down outright. */
const windBladeExecute = (enemy: Enemy, context: SkillContext) => {
  if (!context.purchases["air_wind_blade"] || enemy.health <= 0) return;
  const threshold = calculateSkillValue(SKILL_BASE_VALUES.AIR_WIND_BLADE_THRESHOLD, "air_wind_blade_threshold_upgrade", context.purchases);
  if (enemy.health > (enemy.maxHealth * threshold) / 100) return;
  const cut = enemy.health;
  hurt(enemy, cut, "air_wind_blade");
  context.bonusDamage.push({ amount: cut, x: enemy.x + 20, y: enemy.y - 24, elementType: "air" });
  context.skillVisuals.push(createSkillVisual(enemy.x + 20, enemy.y + 15, 26, Date.now(), { style: "wind_blade", duration: 380 }));
};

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
      hurt(enemy, additionalDamage, "air_critical_hit");

      context.bonusDamage.push({
        amount: criticalDamage,
        x: enemy.x + 20,
        y: enemy.y - 10,
        elementType: "air",
      });

      if (context.achievementEvents) {
        context.achievementEvents.criticalHitCount++;
      }

      windBladeExecute(enemy, context);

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
