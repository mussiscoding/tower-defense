import type { EnemyType } from "../types/GameState";
import { ENEMY_SPRITES, type EnemySpriteKey } from "../data/enemySprites";
import { guardianTierSprite, isFinalGuardian } from "./gameLogic/waveGenerator";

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

const SCALE: Partial<Record<EnemyType, number>> = { slime_child: 0.7, guardian: 4 };

/** On-screen size of an enemy's sprite in px, including Enemy.tsx's scaleMap. */
export function enemySpriteSize(enemyType: EnemyType | undefined, guardianMilestone: number | undefined) {
  const { srcRect, displayHeight } = ENEMY_SPRITES[spriteKeyFor(enemyType, guardianMilestone)];
  // Level 100's fourteen guardians are smaller than the usual ones so they fit on the field.
  const scale = isFinalGuardian(guardianMilestone) ? 2.5 : SCALE[enemyType ?? "skeleton"] ?? 1;
  return { w: (srcRect[2] / srcRect[3]) * displayHeight, h: displayHeight, scale };
}
