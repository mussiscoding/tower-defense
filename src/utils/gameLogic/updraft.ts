import type { Enemy, DamageNumber } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import type { ElementData, MageProgress } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../../data/allSkills";
import { createDamageNumber } from "./uiUtils";
import { grantElementXP } from "./mutations";
import { hurt } from "./damageLedger";

const PULL = 0.08; // fraction of the way to the whirl's middle per tick while lifted

/** How high (px) an enemy lifted by Updraft is above its shadow right now. */
export const airborneHeight = (airborne: NonNullable<Enemy["airborne"]>, currentTime: number) => {
  const { AIR_UPDRAFT_RISE_MS: rise, AIR_UPDRAFT_HANG_MS: hang, AIR_UPDRAFT_DROP_MS: drop } = SKILL_BASE_VALUES;
  const t = currentTime - airborne.start;
  const top = 46;
  if (t < rise) return top * (1 - (1 - t / rise) ** 2);
  if (t < rise + hang) return top + Math.sin((t - rise) / 140) * 3;
  return top * Math.max(0, 1 - ((t - rise - hang) / drop) ** 2);
};

/**
 * Enemies lifted by Updraft: drawn in towards the whirl's middle while they
 * rise and hang, then slammed into the ground for their damage. Mutates enemies.
 */
export const processAirborne = (
  enemies: Enemy[],
  elements: Record<ElementType, ElementData>,
  currentTime: number,
  mageProgress?: Record<ElementType, MageProgress>,
): DamageNumber[] => {
  const damageNumbers: DamageNumber[] = [];
  const dropAt = SKILL_BASE_VALUES.AIR_UPDRAFT_RISE_MS + SKILL_BASE_VALUES.AIR_UPDRAFT_HANG_MS;
  for (const e of enemies) {
    const a = e.airborne;
    if (!a || e.health <= 0) continue;
    if (currentTime >= a.landAt) {
      e.airborne = undefined;
      hurt(e, a.damage, "air_updraft", currentTime);
      damageNumbers.push(createDamageNumber(a.damage, e.x + 10, e.y - 10, "air", currentTime, true));
      grantElementXP(elements, "air", a.damage, mageProgress?.air);
      continue;
    }
    if (currentTime - a.start < dropAt) {
      e.x += (a.cx - (e.x + 10)) * PULL;
      e.y += (a.cy - (e.y + 15)) * PULL;
    }
  }
  return damageNumbers;
};
