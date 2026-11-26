import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { GAME_DIMENSIONS, MAGE_Y } from "../../constants/gameDimensions";
import { MAGE_STAFF_HEAD } from "../../constants/mageLayout";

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

  // Calculate damage (but don't deal it yet — wait for charge-up to finish)
  const element = context.elements["fire"];
  const baseDamage = element?.baseStats.damage || 9;
  const damage = Math.floor(baseDamage * SKILL_BASE_VALUES.FIRE_LIGHTNING_BOLT_MULTIPLIER);

  // Lightning bolt visual from fire mage to target
  // Damage is dealt when charge-up phase ends (75% of duration)
  const now = Date.now();
  context.lightningBolts.push({
    id: `lightning_${now}_${Math.random().toString(36).slice(2, 7)}`,
    sourceX: GAME_DIMENSIONS.DEFENDER_SPAWN_X + MAGE_STAFF_HEAD.x,
    sourceY: MAGE_Y.fire + MAGE_STAFF_HEAD.y,
    targetX: target.x + 15,
    targetY: target.y + 15,
    startTime: now,
    duration: 2000,
    pendingDamage: {
      targetId: target.id,
      amount: damage,
      elementType: "fire",
    },
  });
};
