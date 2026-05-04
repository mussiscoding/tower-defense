import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";

// Air Double Attack Speed global cast handler
// When activated, ALL mages attack at 2x speed for the duration
export const airDoubleAttackSpeedGlobalCast = (context: SkillContext) => {
  context.attackSpeedBuff = {
    startTime: Date.now(),
    duration: SKILL_BASE_VALUES.AIR_DOUBLE_SPEED_DURATION,
    multiplier: 2,
  };
};
