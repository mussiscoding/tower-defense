import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";
import { createSkillVisual } from "../../utils/gameLogic/arrow";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";

// A wall of wind sweeps from the castle across the whole field, giving every
// enemy it passes a small hit and shoving it back towards the forest.
export const airGustGlobalCast = (context: SkillContext) => {
  const now = Date.now();
  const duration = SKILL_BASE_VALUES.AIR_GUST_SWEEP_MS;
  const damage = Math.max(1, Math.floor((context.elements.air?.baseStats.damage || 9) * SKILL_BASE_VALUES.AIR_GUST_DAMAGE_MULT));
  const pushDistance = calculateSkillValue(SKILL_BASE_VALUES.AIR_GUST_PUSH, "air_gust_force_upgrade", context.purchases);

  context.sweeps?.push({
    id: `gust_${now}_${Math.random().toString(36).slice(2, 9)}`,
    element: "air",
    source: "air_gust",
    startTime: now,
    duration,
    damage,
    pushDistance,
  });
  context.skillVisuals.push(
    createSkillVisual(GAME_DIMENSIONS.WIDTH / 2, GAME_DIMENSIONS.HEIGHT / 2, 0, now, {
      style: "gust",
      duration: duration + 400, // streaks trail off after the front reaches the edge
    }),
  );
};
