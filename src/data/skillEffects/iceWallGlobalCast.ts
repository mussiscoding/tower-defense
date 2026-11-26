import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";

// A crystal wall rises right in front of the leading enemies, stopping
// everything behind it so a crowd piles up, then shatters over them.
export const iceWallGlobalCast = (context: SkillContext) => {
  const enemies = context.enemies.filter(
    (e) => e.health > 0 && e.x > GAME_DIMENSIONS.CASTLE_WIDTH && e.x < GAME_DIMENSIONS.WIDTH - 20,
  );
  if (enemies.length === 0) return;

  const front = Math.min(...enemies.map((e) => e.x));
  const x = Math.max(GAME_DIMENSIONS.CASTLE_WIDTH + 100, Math.min(700, front - 40));
  const hold = calculateSkillValue(SKILL_BASE_VALUES.ICE_WALL_HOLD, "ice_wall_hold_upgrade", context.purchases);
  const now = Date.now();
  context.iceWalls?.push({
    id: `ice_wall_${now}_${Math.random().toString(36).slice(2, 9)}`,
    x,
    startTime: now,
    hp: hold,
    maxHp: hold,
    pressing: 0,
    shatterDamage: Math.max(1, Math.floor((context.elements.ice?.baseStats.damage || 9) * SKILL_BASE_VALUES.ICE_WALL_SHATTER_MULT)),
  });
};
