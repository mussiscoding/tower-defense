import type { Enemy, SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { getPermafrostFreezeDurationMs } from "../../utils/skills";

// Shatter onEnemyDeath handler - frozen enemies explode and freeze nearby enemies
export const shatterOnEnemyDeath = (
  enemy: Enemy,
  context: SkillContext
) => {
  const now = Date.now();

  // Only trigger if the dying enemy was frozen
  if (!enemy.freezeUntil || now > enemy.freezeUntil) return;

  const radius = SKILL_BASE_VALUES.SHATTER_RADIUS;
  const radiusSq = radius * radius;

  const freezeDurationMs = getPermafrostFreezeDurationMs(context.purchases);

  for (const e of context.enemies) {
    if (e.id === enemy.id || e.health <= 0) continue;

    const dx = e.x - enemy.x;
    const dy = e.y - enemy.y;
    const distSq = dx * dx + dy * dy;

    if (distSq > radiusSq) continue;

    // Freeze the nearby enemy
    e.freezeUntil = Math.max(e.freezeUntil || 0, now + freezeDurationMs);
  }

  // Visual: blue circle showing shatter radius
  context.splashEffects.push({
    id: `shatter_${now}_${Math.random().toString(36).substr(2, 9)}`,
    centerX: enemy.x + 10,
    centerY: enemy.y + 15,
    radius,
    startTime: now,
    duration: 400,
    style: "ice",
  });
};
