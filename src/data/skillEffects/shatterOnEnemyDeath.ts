import type { Enemy, SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";

// Shatter onEnemyDeath handler - frozen enemies explode and freeze nearby enemies
export const shatterOnEnemyDeath = (
  enemy: Enemy,
  context: SkillContext
) => {
  const now = Date.now();

  // Only trigger if the dying enemy was frozen (slowEffect === 100)
  if (enemy.slowEffect !== 100) return;
  if (!enemy.slowEndTime || now > enemy.slowEndTime) return;

  const radius = SKILL_BASE_VALUES.SHATTER_RADIUS;
  const radiusSq = radius * radius;

  for (const e of context.enemies) {
    if (e.id === enemy.id || e.health <= 0) continue;

    const dx = e.x - enemy.x;
    const dy = e.y - enemy.y;
    const distSq = dx * dx + dy * dy;

    if (distSq > radiusSq) continue;

    // Freeze the nearby enemy
    e.slowEffect = 100;
    e.slowEndTime = now + SKILL_BASE_VALUES.FREEZE_DURATION;
  }
};
