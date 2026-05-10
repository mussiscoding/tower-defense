import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";

// Air Double Attack Speed global cast handler
// When activated, ALL mages attack at increased speed for the duration
export const airDoubleAttackSpeedGlobalCast = (context: SkillContext) => {
  const multiplier = calculateSkillValue(
    SKILL_BASE_VALUES.AIR_DOUBLE_SPEED_MULTIPLIER,
    "air_double_speed_multiplier_upgrade",
    context.purchases
  );
  const duration = calculateSkillValue(
    SKILL_BASE_VALUES.AIR_DOUBLE_SPEED_DURATION,
    "air_double_speed_duration_upgrade",
    context.purchases
  );

  context.attackSpeedBuff = {
    startTime: Date.now(),
    duration,
    multiplier,
  };
};
