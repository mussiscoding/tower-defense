import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";
import { createSkillVisual } from "../../utils/gameLogic/arrow";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";

// A whirl opens under the thickest cluster and lifts every enemy in it into
// the air, where they hang helpless before being slammed down.
export const airUpdraftGlobalCast = (context: SkillContext) => {
  const candidates = context.enemies.filter(
    (e) => e.health > 0 && !e.airborne && !e.carried && !e.madness && e.x > GAME_DIMENSIONS.CASTLE_WIDTH && e.x < GAME_DIMENSIONS.WIDTH - 20,
  );
  if (candidates.length === 0) return;

  const r = calculateSkillValue(SKILL_BASE_VALUES.AIR_UPDRAFT_RADIUS, "air_updraft_reach_upgrade", context.purchases);
  const centre = (e: (typeof candidates)[number]) => ({ x: e.x + 10, y: e.y + 15 });
  let best = centre(candidates[0]);
  let bestCount = -1;
  for (const e of candidates) {
    const c = centre(e);
    const count = candidates.filter((o) => Math.hypot(o.x + 10 - c.x, o.y + 15 - c.y) <= r).length;
    if (count > bestCount) {
      best = c;
      bestCount = count;
    }
  }

  const now = Date.now();
  const { AIR_UPDRAFT_RISE_MS: rise, AIR_UPDRAFT_HANG_MS: hang, AIR_UPDRAFT_DROP_MS: drop } = SKILL_BASE_VALUES;
  const damage = Math.max(1, Math.floor((context.elements.air?.baseStats.damage || 9) * SKILL_BASE_VALUES.AIR_UPDRAFT_DAMAGE_MULT));
  for (const e of candidates) {
    if (Math.hypot(e.x + 10 - best.x, e.y + 15 - best.y) > r) continue;
    e.airborne = { start: now, landAt: now + rise + hang + drop, damage, cx: best.x, cy: best.y };
  }
  context.skillVisuals.push(
    createSkillVisual(best.x, best.y, r, now, { style: "updraft", duration: rise + hang + drop + 500 }),
  );
};
