import type { Enemy, SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";

// Ice Slow onHit handler - applies slow effect to enemies
export const iceSlowOnHit = (
  enemy: Enemy,
  _damage: number,
  _context: SkillContext
) => {
  const slowEffectPercent = SKILL_BASE_VALUES.ICE_SLOW_EFFECT;

  const slowDuration = 3000; // 3 seconds in milliseconds
  const currentTime = Date.now();

  // Apply slow effect to enemy
  enemy.slowEffect = slowEffectPercent;
  enemy.slowEndTime = currentTime + slowDuration;
};
