import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";
import { GAME_DIMENSIONS, MAGE_Y } from "../../constants/gameDimensions";
import { MAGE_FEET } from "../../constants/mageLayout";

// A stone golem climbs out of the ground below the wall and goes to punch
// enemies until it crumbles.
export const earthGolemGlobalCast = (context: SkillContext) => {
  const now = Date.now();
  const life = calculateSkillValue(SKILL_BASE_VALUES.EARTH_GOLEM_DURATION, "earth_golem_duration_upgrade", context.purchases);
  context.golems?.push({
    id: `golem_${now}_${Math.random().toString(36).slice(2, 9)}`,
    x: GAME_DIMENSIONS.CASTLE_WIDTH + 30,
    y: MAGE_Y.earth + MAGE_FEET.y,
    startTime: now,
    until: now + life,
    facing: 1,
    moving: false,
    lastPunch: 0,
    damage: Math.max(1, Math.floor((context.elements.earth?.baseStats.damage || 9) * SKILL_BASE_VALUES.EARTH_GOLEM_PUNCH_MULT)),
  });
};
