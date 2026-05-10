import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { MAGE_POSITIONS } from "../../constants/gameDimensions";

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

  // Lightning bolt visual from fire mage to target
  const now = Date.now();
  context.lightningBolts.push({
    id: `lightning_${now}_${Math.random().toString(36).slice(2, 7)}`,
    sourceX: 55,
    sourceY: MAGE_POSITIONS.fire.center,
    targetX: target.x + 15,
    targetY: target.y + 15,
    startTime: now,
    duration: 350,
    variant: Math.floor(Math.random() * 3),
  });
};
