import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";

// Raises the Ice Lens: projectiles crossing it split until it goes (see iceLens.ts).
export const iceLensGlobalCast = (context: SkillContext) => {
  context.iceLensUntil = Date.now() + SKILL_BASE_VALUES.ICE_LENS_WINDOW;
};
