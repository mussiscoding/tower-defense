import type { Enemy, SkillContext } from "../../types/GameState";
import { getPermafrostFreezeDurationMs } from "../../utils/skills";

// Ice Permafrost onHit handler - freezes enemy on first ice arrow hit
export const icePermafrostOnHit = (enemy: Enemy, _damage: number, context: SkillContext) => {
  if ((enemy.permafrostCount || 0) >= 1) return;

  enemy.permafrostCount = (enemy.permafrostCount || 0) + 1;
  enemy.freezeUntil = Date.now() + getPermafrostFreezeDurationMs(context.purchases);
};
