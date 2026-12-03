import type { Enemy, SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";
import { hurt } from "../../utils/gameLogic/damageLedger";

// Any fire hit, including chain bounces, can burst into a cone of flame.
export const fireFlameBurstOnHit = (enemy: Enemy, damage: number, context: SkillContext) => {
  if (Math.random() >= SKILL_BASE_VALUES.FIRE_FLAME_BURST_CHANCE) return;

  const range = calculateSkillValue(
    SKILL_BASE_VALUES.FIRE_FLAME_BURST_RANGE,
    "fire_flame_burst_range_upgrade",
    context.purchases,
  );
  const rangeSq = range * range;
  const burst = Math.max(1, Math.floor(damage * SKILL_BASE_VALUES.FIRE_FLAME_BURST_DAMAGE_MULT));
  const halfCone = Math.PI / 6; // 30 degrees each side = 60 total
  const now = Date.now();

  for (const e of context.enemies) {
    if (e.id === enemy.id || e.health <= 0) continue;

    const dx = e.x - enemy.x;
    const dy = e.y - enemy.y;
    const distSq = dx * dx + dy * dy;

    if (distSq > rangeSq || distSq === 0) continue;

    const angle = Math.atan2(dy, dx);
    if (Math.abs(angle) <= halfCone) {
      hurt(e, burst, "fire_flame_burst");

      context.bonusDamage.push({
        amount: burst,
        x: e.x + (Math.random() - 0.5) * 20,
        y: e.y - 10,
        elementType: "fire",
      });
    }
  }

  context.coneEffects.push({
    id: `cone_${now}_${Math.random().toString(36).substr(2, 9)}`,
    originX: enemy.x + 10,
    originY: enemy.y + 15,
    direction: 0,
    range,
    spreadAngle: Math.PI / 3,
    startTime: now,
    duration: SKILL_BASE_VALUES.FIRE_FLAME_BURST_MS,
  });
};
