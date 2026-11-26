import type { EnemyType } from "../types/GameState";
import { ENEMY_SPRITES, type EnemySpriteKey } from "../data/enemySprites";
import { guardianTierSprite } from "./gameLogic/waveGenerator";

// Map every EnemyType to a sprite key. Slime children reuse the slime sprite
// (they render smaller via Enemy.tsx's scaleMap). Guardians use the sprite of
// the armor tier that joins the window at their milestone, so beating a
// guardian previews the enemies about to appear in normal waves.
export function spriteKeyFor(
  enemyType: EnemyType | undefined,
  guardianMilestone: number | undefined,
): EnemySpriteKey {
  if (!enemyType) return "skeleton";
  if (enemyType === "slime_child") return "slime";
  if (enemyType === "guardian") {
    const tier = guardianMilestone !== undefined ? guardianTierSprite(guardianMilestone) : undefined;
    if (tier && tier in ENEMY_SPRITES) return tier as EnemySpriteKey;
    return "axeman";
  }
  if (enemyType in ENEMY_SPRITES) return enemyType as EnemySpriteKey;
  return "skeleton";
}
