import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";

// Opens the Echo window: every skill any mage casts in it happens again a
// moment later (see globalSkills.ts and defender.ts).
export const earthEchoGlobalCast = (context: SkillContext) => {
  context.echoUntil = Date.now() + calculateSkillValue(SKILL_BASE_VALUES.EARTH_ECHO_WINDOW, "earth_echo_window_upgrade", context.purchases);
};
