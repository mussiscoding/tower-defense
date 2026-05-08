import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";

// Fire Lightning Bolt - massive damage to highest HP enemy
export const fireLightningBoltGlobalCast = (
  context: SkillContext
) => {
  const aliveEnemies = context.enemies.filter((e) => e.health > 0);
  if (aliveEnemies.length === 0) return;

  // Target highest HP enemy
  const target = aliveEnemies.reduce((highest, current) =>
    current.health > highest.health ? current : highest
  );

  // Deal multiplier × fire mage base damage
  const element = context.elements["fire"];
  const baseDamage = element?.baseStats.damage || 9;
  const damage = Math.floor(baseDamage * SKILL_BASE_VALUES.FIRE_LIGHTNING_BOLT_MULTIPLIER);

  target.health = Math.max(0, target.health - damage);

  context.bonusDamage.push({
    amount: damage,
    x: target.x + 10,
    y: target.y - 10,
    elementType: "fire",
  });

  // TODO: Add visual lightning bolt effect
};
