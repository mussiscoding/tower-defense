import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";

// A dragon makes one pass across the field, breathing fire on enemies below it.
export const fireDragonGlobalCast = (context: SkillContext) => {
  const now = Date.now();
  context.dragons?.push({
    id: `dragon_${now}_${Math.random().toString(36).slice(2, 9)}`,
    startTime: now,
    duration: calculateSkillValue(SKILL_BASE_VALUES.FIRE_DRAGON_FLIGHT_MS, "fire_dragon_flight_upgrade", context.purchases),
    seed: Math.random(),
    damage: Math.max(1, Math.floor((context.elements.fire?.baseStats.damage || 9) * SKILL_BASE_VALUES.FIRE_DRAGON_DAMAGE_MULT)),
    lastBreath: 0,
  });
};
