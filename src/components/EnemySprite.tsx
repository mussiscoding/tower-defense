import React from "react";
import type { EnemyType } from "../types/GameState";
import { ENEMY_SPRITES, type EnemySpriteKey } from "../data/enemySprites";
import "./EnemySprite.css";

interface EnemySpriteProps {
  enemyType?: EnemyType;
  isPaused?: boolean;
}

const FRAME_DURATION_MS = 130;
const TILE = 100;

// Map every EnemyType to a sprite key. Slime children reuse the slime sprite
// (they render smaller via Enemy.tsx's scaleMap). Guardian temporarily reuses
// the axeman sprite until we design a dedicated boss visual.
function spriteKeyFor(enemyType: EnemyType | undefined): EnemySpriteKey {
  if (!enemyType) return "skeleton";
  if (enemyType === "slime_child") return "slime";
  if (enemyType === "guardian") return "axeman";
  if (enemyType in ENEMY_SPRITES) return enemyType as EnemySpriteKey;
  return "skeleton";
}

const EnemySprite: React.FC<EnemySpriteProps> = ({
  enemyType,
  isPaused = false,
}) => {
  const config = ENEMY_SPRITES[spriteKeyFor(enemyType)];
  const { src, frameCount, srcRect, displayHeight } = config;
  const [rx, ry, rw, rh] = srcRect;

  const scale = displayHeight / rh;
  const displayW = Math.round(rw * scale);
  const displayH = displayHeight;

  const now = isPaused ? 0 : Date.now();
  const frame = Math.floor(now / FRAME_DURATION_MS) % frameCount;

  const srcX = frame * TILE + rx;
  const srcY = ry;
  const imgWidth = frameCount * TILE;
  const bgW = Math.round(imgWidth * scale);
  const bgH = Math.round(TILE * scale);

  return (
    <div
      className="enemy-sprite"
      style={{
        width: `${displayW}px`,
        height: `${displayH}px`,
        backgroundImage: `url(${src})`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${bgW}px ${bgH}px`,
        backgroundPosition: `-${Math.round(srcX * scale)}px -${Math.round(srcY * scale)}px`,
        imageRendering: "pixelated",
      }}
    />
  );
};

export default EnemySprite;
