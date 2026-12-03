import type { Enemy, DamageNumber, GoldPopup, MageProgress } from "../../types/GameState";
import type { ElementData } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import { createDamageNumber } from "./uiUtils";
import { grantElementXP } from "./mutations";
import { handleEnemyDeath } from "./enemy";
import { hurt } from "./damageLedger";

const MADNESS_HIT_RADIUS = 20; // pixels — close enough to count as contact

interface MadnessResult {
  damageNumbers: DamageNumber[];
  goldGained: number;
  goldPopups: GoldPopup[];
  killedEnemies: Enemy[];
}

const EMPTY_RESULT: MadnessResult = { damageNumbers: [], goldGained: 0, goldPopups: [], killedEnemies: [] };

/**
 * Process maddened enemies: move them toward their target, deal damage on contact, then die.
 * Mutates enemies array in place.
 */
export const processMadness = (
  enemies: Enemy[],
  elements: Record<ElementType, ElementData>,
  now: number,
  mageProgress: Record<ElementType, MageProgress>,
  goldMultiplier: number,
): MadnessResult => {
  // Early bail — most ticks have no maddened enemies
  if (!enemies.some((e) => e.madness && e.health > 0)) return EMPTY_RESULT;

  const damageNumbers: DamageNumber[] = [];
  const goldPopups: GoldPopup[] = [];
  const killedEnemies: Enemy[] = [];
  let goldGained = 0;

  for (const enemy of enemies) {
    if (!enemy.madness || enemy.health <= 0) continue;

    const target = enemies.find((e) => e.id === enemy.madness!.targetEnemyId && e.health > 0);

    if (!target) {
      // Target is dead — maddened enemy just dies
      hurt(enemy, enemy.health, "air_madness", now);
      killedEnemies.push(enemy);
      continue;
    }

    // Move toward target
    const dx = target.x - enemy.x;
    const dy = target.y - enemy.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist <= MADNESS_HIT_RADIUS) {
      // Contact! Deal current HP as damage to target, then die
      const damage = enemy.health;
      hurt(target, damage, "air_madness", now);

      // Damage number on the target
      damageNumbers.push(
        createDamageNumber(damage, target.x + 10, target.y, "air", now)
      );

      // Grant XP to air element for the damage dealt
      grantElementXP(elements, "air", damage, mageProgress.air);

      // Check if target died
      if (target.health <= 0) {
        killedEnemies.push(target);
        const { goldGained: g, goldPopups: gp } = handleEnemyDeath(target, now, goldMultiplier);
        goldGained += g;
        goldPopups.push(...gp);
      }

      // Maddened enemy dies (no gold reward — they're the weapon, not the kill)
      hurt(enemy, enemy.health, "air_madness", now);
      killedEnemies.push(enemy);
    } else {
      // Move toward target
      const moveX = (dx / dist) * enemy.madness.speed;
      const moveY = (dy / dist) * enemy.madness.speed;
      enemy.x += moveX;
      enemy.y += moveY;
    }
  }

  return { damageNumbers, goldGained, goldPopups, killedEnemies };
};
