import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";

export const iceAbsoluteZeroGlobalCast = (context: SkillContext) => {
  const now = Date.now();
  const aliveEnemies = context.enemies.filter((e) => e.health > 0);
  if (aliveEnemies.length === 0) return;

  // Freeze ALL enemies on the map
  for (const enemy of aliveEnemies) {
    enemy.freezeUntil = Math.max(enemy.freezeUntil || 0, now + SKILL_BASE_VALUES.ICE_ABSOLUTE_ZERO_DURATION);
  }
};
