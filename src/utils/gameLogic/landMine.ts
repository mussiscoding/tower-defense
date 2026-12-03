import type { Enemy, LandMineData, DamageNumber, ElementData, MageProgress } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import { SKILL_BASE_VALUES } from "../../data/allSkills";
import { createDamageNumber } from "./uiUtils";
import { grantElementXP } from "./mutations";
import { hurt } from "./damageLedger";

/**
 * Process all active land mines: check enemy contact, apply damage, manage explosion animation.
 * Mutates mines and enemies in place.
 */
export const processLandMines = (
  mines: LandMineData[],
  enemies: Enemy[],
  elements: Record<ElementType, ElementData>,
  currentTime: number,
  mageProgress?: Record<ElementType, MageProgress>
): { activeMines: LandMineData[]; damageNumbers: DamageNumber[] } => {
  const damageNumbers: DamageNumber[] = [];
  const activeMines: LandMineData[] = [];
  const contactRadiusSq =
    SKILL_BASE_VALUES.LAND_MINE_CONTACT_RADIUS *
    SKILL_BASE_VALUES.LAND_MINE_CONTACT_RADIUS;

  for (const mine of mines) {
    // Detonated mine: keep during explosion animation, remove after
    if (mine.detonatedTime !== undefined) {
      if (currentTime - mine.detonatedTime < SKILL_BASE_VALUES.LAND_MINE_EXPLOSION_DURATION) {
        activeMines.push(mine);
      }
      // Either still animating (kept) or animation done (dropped)
      continue;
    }

    // Not detonated: check for enemy contact
    const splashRadiusSq = mine.splashRadius * mine.splashRadius;

    for (const enemy of enemies) {
      if (enemy.health <= 0) continue;

      const enemyX = enemy.x + 10;
      const enemyY = enemy.y + 15;
      const dx = enemyX - mine.x;
      const dy = enemyY - mine.y;

      if (dx * dx + dy * dy <= contactRadiusSq) {
        // Detonate!
        mine.detonatedTime = currentTime;

        // Apply splash damage to all enemies within splash radius
        for (const target of enemies) {
          if (target.health <= 0) continue;
          const tx = target.x + 10;
          const ty = target.y + 15;
          const sdx = tx - mine.x;
          const sdy = ty - mine.y;

          if (sdx * sdx + sdy * sdy <= splashRadiusSq) {
            const actualDamage = Math.min(mine.damage, target.health);
            hurt(target, mine.damage, "earth_land_mines", currentTime);
            damageNumbers.push(
              createDamageNumber(
                mine.damage,
                target.x + 10,
                target.y - 10,
                "earth",
                currentTime
              )
            );
            // Grant earth XP for damage dealt
            if (actualDamage > 0) {
              grantElementXP(elements, "earth", actualDamage, mageProgress?.earth);
            }
          }
        }

        break; // Mine can only detonate once
      }
    }

    // Keep mine (either still waiting or just detonated and animating)
    activeMines.push(mine);
  }

  return { activeMines, damageNumbers };
};
