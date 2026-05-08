import type { SkillContext, AoeZoneData } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";

export const fireFirestormGlobalCast = (context: SkillContext) => {
  const now = Date.now();
  const aliveEnemies = context.enemies.filter((e) => e.health > 0);
  if (aliveEnemies.length === 0) return;

  // Center on a random alive enemy
  const target = aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)];
  const x = target.x + 10;
  const y = target.y + 15;

  const element = context.elements["fire"];
  const baseDamage = element?.baseStats.damage || 9;
  // Higher damage than blizzard since no slow — deal ~9x base over duration
  const damagePerTick = Math.max(1, Math.floor((baseDamage * 9) / 100));

  const firestorm: AoeZoneData = {
    id: `firestorm_${now}_${Math.random().toString(36).substr(2, 9)}`,
    x,
    y,
    radius: SKILL_BASE_VALUES.FIRE_FIRESTORM_RADIUS,
    startTime: now,
    duration: calculateSkillValue(
      SKILL_BASE_VALUES.FIRE_FIRESTORM_DURATION / 1000,
      "fire_firestorm_duration_upgrade",
      context.purchases
    ) * 1000,
    slowEffect: 0,
    damagePerTick,
    elementType: "fire",
  };

  context.aoeZones.push(firestorm);
};
