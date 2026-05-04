import type { Enemy, TornadoData, DamageNumber } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import type { ElementData, MageProgress } from "../../types/GameState";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { createDamageNumber } from "./uiUtils";
import { grantElementXP } from "./mutations";

const FLUSH_INTERVAL = 5; // Flush accumulated damage every 5 ticks (250ms)
const BOUNCE_MARGIN = 50; // Keep tornado away from top/bottom edges

/**
 * Process all active tornados: move, bounce, damage enemies, batch damage numbers.
 * Mutates tornados and enemies in place.
 */
export const processTornados = (
  tornados: TornadoData[],
  enemies: Enemy[],
  elements: Record<ElementType, ElementData>,
  currentTime: number,
  mageProgress?: Record<ElementType, MageProgress>
): { activeTornados: TornadoData[]; damageNumbers: DamageNumber[] } => {
  const damageNumbers: DamageNumber[] = [];

  // Remove expired tornados
  const activeTornados = tornados.filter(
    (t) => currentTime < t.startTime + t.duration
  );

  for (const tornado of activeTornados) {
    // Move
    tornado.x += tornado.directionX * tornado.speed;
    tornado.y += tornado.directionY * tornado.speed;

    // Bounce off edges
    if (tornado.x < GAME_DIMENSIONS.CASTLE_WIDTH || tornado.x > GAME_DIMENSIONS.WIDTH) {
      tornado.directionX *= -1;
      tornado.x = Math.max(GAME_DIMENSIONS.CASTLE_WIDTH, Math.min(GAME_DIMENSIONS.WIDTH, tornado.x));
    }
    if (tornado.y < BOUNCE_MARGIN || tornado.y > GAME_DIMENSIONS.HEIGHT - BOUNCE_MARGIN) {
      tornado.directionY *= -1;
      tornado.y = Math.max(BOUNCE_MARGIN, Math.min(GAME_DIMENSIONS.HEIGHT - BOUNCE_MARGIN, tornado.y));
    }

    // Damage enemies in radius (squared distance for performance)
    const radiusSq = tornado.radius * tornado.radius;
    for (const enemy of enemies) {
      if (enemy.health <= 0) continue;
      const dx = enemy.x + 10 - tornado.x;
      const dy = enemy.y + 15 - tornado.y;
      if (dx * dx + dy * dy <= radiusSq) {
        enemy.health = Math.max(0, enemy.health - tornado.damagePerTick);
        const accumulated = (tornado.accumulatedDamage.get(enemy.id) || 0) + tornado.damagePerTick;
        tornado.accumulatedDamage.set(enemy.id, accumulated);
      }
    }

    // Flush accumulated damage numbers periodically
    tornado.ticksSinceFlush++;
    if (tornado.ticksSinceFlush >= FLUSH_INTERVAL) {
      tornado.ticksSinceFlush = 0;
      for (const [enemyId, accumulated] of tornado.accumulatedDamage) {
        const enemy = enemies.find((e) => e.id === enemyId);
        if (enemy && accumulated > 0) {
          damageNumbers.push(
            createDamageNumber(accumulated, enemy.x + 10, enemy.y - 10, "air", currentTime)
          );
          // Grant XP for the accumulated damage
          grantElementXP(elements, "air", accumulated, mageProgress?.air);
        }
      }
      tornado.accumulatedDamage.clear();
    }
  }

  return { activeTornados, damageNumbers };
};
