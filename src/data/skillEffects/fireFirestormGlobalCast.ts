import type { SkillContext, AoeZoneData } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";
import { createSkillVisual } from "../../utils/gameLogic/arrow";
import { pickWeightedCluster } from "../../utils/gameLogic/targeting";

export const fireFirestormGlobalCast = (context: SkillContext) => {
  const now = Date.now();
  const aliveEnemies = context.enemies.filter((e) => e.health > 0);
  if (aliveEnemies.length === 0) return;

  // Centre on a cluster, likelier the bigger it is.
  const target = pickWeightedCluster(aliveEnemies, SKILL_BASE_VALUES.FIRE_FIRESTORM_RADIUS)!;
  const x = target.x + 10;
  const y = target.y + 15;

  const element = context.elements["fire"];
  const baseDamage = element?.baseStats.damage || 9;
  // Higher damage than blizzard since no slow — deal ~9x base over duration
  const damagePerTick = Math.max(1, Math.floor((baseDamage * 9) / 100));

  const radius = SKILL_BASE_VALUES.FIRE_FIRESTORM_RADIUS;
  const duration = calculateSkillValue(
    SKILL_BASE_VALUES.FIRE_FIRESTORM_DURATION,
    "fire_firestorm_duration_upgrade",
    context.purchases
  );

  const firestorm: AoeZoneData = {
    id: `firestorm_${now}_${Math.random().toString(36).substr(2, 9)}`,
    x,
    y,
    radius,
    startTime: now,
    duration,
    slowEffect: 0,
    damagePerTick,
    elementType: "fire",
    source: "fire_firestorm",
  };

  context.aoeZones.push(firestorm);
  context.skillVisuals.push(
    createSkillVisual(x, y, radius, now, { style: "firestorm", duration }),
  );
};
