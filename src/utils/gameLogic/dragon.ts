import type { DragonData, DamageNumber, Enemy } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import type { ElementData, MageProgress } from "../../types/GameState";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { SKILL_BASE_VALUES } from "../../data/allSkills";
import { createDamageNumber } from "./uiUtils";
import { grantElementXP } from "./mutations";
import { hurt } from "./damageLedger";

const START_X = GAME_DIMENSIONS.CASTLE_WIDTH - 40;
const END_X = GAME_DIMENSIONS.WIDTH + 80; // well into the trees, so it flies off
/** How long a breath stays on screen after it's breathed. */
export const DRAGON_BREATH_SHOW_MS = 380;

/**
 * Where the dragon is: crossing left to right, surging and easing as it goes,
 * on a wandering path of three layered waves (a long swoop, a weave, a wobble)
 * shaped by its seed, so no two passes look alike. Shared by the logic and the
 * renderer.
 */
export const dragonPosition = (d: DragonData, currentTime: number) => {
  const p = Math.min(1, Math.max(0, (currentTime - d.startTime) / d.duration));
  const s2 = (d.seed * 7.31) % 1;
  const s3 = (d.seed * 13.7) % 1;
  // Never goes backwards: the surge term's slope is always less than 1.
  const along = p + Math.sin(p * Math.PI * 3 + s2 * 6) * 0.06;
  const mid = GAME_DIMENSIONS.HEIGHT / 2;
  const y =
    mid +
    Math.sin(p * Math.PI * 1.7 + d.seed * 6) * 120 +
    Math.sin(p * Math.PI * 4.3 + s2 * 6) * 60 +
    Math.sin(p * Math.PI * 9.1 + s3 * 6) * 18;
  return { x: START_X + along * (END_X - START_X), y: Math.max(70, Math.min(GAME_DIMENSIONS.HEIGHT - 60, y)), p };
};

/**
 * Fly each dragon along its pass; every breath interval it breathes fire on the
 * nearest enemy in reach, anywhere but the 90° straight behind it (full damage,
 * half to enemies beside it). Mutates dragons and enemies.
 */
export const processDragons = (
  dragons: DragonData[],
  enemies: Enemy[],
  elements: Record<ElementType, ElementData>,
  currentTime: number,
  mageProgress?: Record<ElementType, MageProgress>,
): { activeDragons: DragonData[]; damageNumbers: DamageNumber[] } => {
  const damageNumbers: DamageNumber[] = [];
  const activeDragons: DragonData[] = [];

  for (const d of dragons) {
    if (currentTime > d.startTime + d.duration) continue;
    activeDragons.push(d);
    if (currentTime < d.startTime || currentTime - d.lastBreath < SKILL_BASE_VALUES.FIRE_DRAGON_BREATH_MS) continue;

    const { x, y } = dragonPosition(d, currentTime);
    let target: Enemy | undefined;
    let best: number = SKILL_BASE_VALUES.FIRE_DRAGON_BREATH_RANGE;
    for (const e of enemies) {
      if (e.health <= 0 || e.x > GAME_DIMENSIONS.WIDTH - 20) continue;
      const dx = e.x + 10 - x;
      const dist = Math.hypot(dx, e.y + 15 - y);
      // It can't breathe into the quarter straight behind it (it flies right).
      if (dx < -Math.SQRT1_2 * dist) continue;
      if (dist < best) {
        best = dist;
        target = e;
      }
    }
    if (!target) continue;
    d.lastBreath = currentTime;
    d.breathX = target.x + 10;
    d.breathY = target.y + 15;
    for (const e of enemies) {
      if (e.health <= 0) continue;
      const isTarget = e.id === target.id;
      if (!isTarget && Math.hypot(e.x + 10 - d.breathX, e.y + 15 - d.breathY) > SKILL_BASE_VALUES.FIRE_DRAGON_BREATH_SPLASH) continue;
      const dmg = isTarget ? d.damage : Math.floor(d.damage / 2);
      hurt(e, dmg, "fire_dragon", currentTime);
      damageNumbers.push(createDamageNumber(dmg, e.x + 10, e.y - 10, "fire", currentTime, isTarget));
      grantElementXP(elements, "fire", dmg, mageProgress?.fire);
    }
  }

  return { activeDragons, damageNumbers };
};
