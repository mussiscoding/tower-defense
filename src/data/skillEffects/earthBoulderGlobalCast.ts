import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";
import { createSkillVisual } from "../../utils/gameLogic/arrow";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";

// A boulder rolls out from the castle along the busiest lane, flattening and
// stunning every enemy in its path.
export const earthBoulderGlobalCast = (context: SkillContext) => {
  const enemies = context.enemies.filter((e) => e.health > 0 && e.x < GAME_DIMENSIONS.WIDTH - 20);
  if (enemies.length === 0) return;

  const radius = SKILL_BASE_VALUES.EARTH_BOULDER_RADIUS;
  // The lane with the most enemies in it.
  let y = enemies[0].y + 15;
  let best = -1;
  for (const e of enemies) {
    const cy = e.y + 15;
    const count = enemies.filter((o) => Math.abs(o.y + 15 - cy) <= radius).length;
    if (count > best) {
      best = count;
      y = cy;
    }
  }
  y = Math.max(radius, Math.min(GAME_DIMENSIONS.HEIGHT - radius, y));

  const now = Date.now();
  const duration = SKILL_BASE_VALUES.EARTH_BOULDER_ROLL_MS;
  context.sweeps?.push({
    id: `boulder_${now}_${Math.random().toString(36).slice(2, 9)}`,
    element: "earth",
    source: "earth_rolling_boulder",
    lane: { y, radius },
    startTime: now,
    duration,
    damage: Math.max(1, Math.floor((context.elements.earth?.baseStats.damage || 9) * SKILL_BASE_VALUES.EARTH_BOULDER_DAMAGE_MULT)),
    stunMs: calculateSkillValue(SKILL_BASE_VALUES.EARTH_BOULDER_STUN, "earth_boulder_stun_upgrade", context.purchases),
  });
  context.skillVisuals.push(
    createSkillVisual(GAME_DIMENSIONS.WIDTH / 2, y, radius, now, {
      style: "boulder",
      duration: duration + 1200, // the trail fades out after it's gone
    }),
  );
};
