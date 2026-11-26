import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";
import { createSkillVisual } from "../../utils/gameLogic/arrow";
import { GAME_DIMENSIONS, MAGE_Y } from "../../constants/gameDimensions";
import { MAGE_BODY } from "../../constants/mageLayout";
import { SNOW_TRAIL_MS } from "../../components/skillVisuals/snowballRenderer";

// The ice mage throws a snowball towards the busiest part of the field. It
// starts small and grows as it rolls, slowing and hurting everything it rolls
// over: a widening cone from the mage to the forest edge.
export const iceSnowballGlobalCast = (context: SkillContext) => {
  const enemies = context.enemies.filter((e) => e.health > 0 && e.x < GAME_DIMENSIONS.WIDTH - 20);
  if (enemies.length === 0) return;

  const startRadius = SKILL_BASE_VALUES.ICE_SNOWBALL_START_RADIUS;
  const endRadius = calculateSkillValue(SKILL_BASE_VALUES.ICE_SNOWBALL_END_RADIUS, "ice_snowball_size_upgrade", context.purchases);
  // Aim where the most enemies are within the ball's final size.
  let endY = enemies[0].y + 15;
  let best = -1;
  for (const e of enemies) {
    const cy = e.y + 15;
    const count = enemies.filter((o) => Math.abs(o.y + 15 - cy) <= endRadius).length;
    if (count > best) {
      best = count;
      endY = cy;
    }
  }
  endY = Math.max(endRadius, Math.min(GAME_DIMENSIONS.HEIGHT - endRadius, endY));
  const startY = MAGE_Y.ice + MAGE_BODY.y;

  const now = Date.now();
  const duration = SKILL_BASE_VALUES.ICE_SNOWBALL_ROLL_MS;
  const lane = { y: startY, radius: startRadius, endY, endRadius };
  context.sweeps?.push({
    id: `snowball_${now}_${Math.random().toString(36).slice(2, 9)}`,
    element: "ice",
    lane,
    startTime: now,
    duration,
    damage: Math.max(1, Math.floor((context.elements.ice?.baseStats.damage || 9) * SKILL_BASE_VALUES.ICE_SNOWBALL_DAMAGE_MULT)),
    slow: { effect: SKILL_BASE_VALUES.ICE_SNOWBALL_SLOW, ms: SKILL_BASE_VALUES.ICE_SNOWBALL_SLOW_MS },
  });
  context.skillVisuals.push(
    createSkillVisual(GAME_DIMENSIONS.WIDTH / 2, startY, endRadius, now, {
      style: "snowball",
      duration: duration + SNOW_TRAIL_MS, // the last of the trail fades after it's gone
      lane,
    }),
  );
};
