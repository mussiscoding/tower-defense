import type { SkillContext, AoeZoneData } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";
import { createSkillVisual } from "../../utils/gameLogic/arrow";

export const iceBlizzardGlobalCast = (context: SkillContext) => {
  const now = Date.now();
  const aliveEnemies = context.enemies.filter((e) => e.health > 0);
  if (aliveEnemies.length === 0) return;

  // Center on a random alive enemy so it always hits at least one
  const target = aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)];
  const x = target.x + 10;
  const y = target.y + 15;

  const element = context.elements["ice"];
  const baseDamage = (element?.baseStats.damage ?? 16) * 0.5;
  const damagePerTick = Math.max(1, Math.floor((baseDamage * 2) / 100));

  const radius = calculateSkillValue(
    SKILL_BASE_VALUES.ICE_BLIZZARD_RADIUS,
    "ice_blizzard_area_upgrade",
    context.purchases
  );

  const duration = SKILL_BASE_VALUES.ICE_BLIZZARD_DURATION;

  const blizzard: AoeZoneData = {
    id: `blizzard_${now}_${Math.random().toString(36).substr(2, 9)}`,
    x,
    y,
    radius,
    startTime: now,
    duration,
    slowEffect: SKILL_BASE_VALUES.ICE_BLIZZARD_SLOW,
    damagePerTick,
    elementType: "ice",
  };

  context.aoeZones.push(blizzard);
  context.skillVisuals.push(
    createSkillVisual(x, y, radius, now, { style: "blizzard", duration }),
  );
};
