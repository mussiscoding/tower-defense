import React, { useMemo } from "react";
import type { SnowBankData } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import iceShardsImg from "../assets/effects/iceshards3.png";
import "./SnowBankEffect.css";

const FRAME_WIDTH = 40;
const FRAME_HEIGHT = 47;
const ENTRY_FRAMES = 3;  // frames 0-2: grow in
const MAIN_FRAME = 3;    // frame 3: hold
const EXIT_START = 4;     // frames 4-6: shatter out
const ENTRY_DURATION = 300; // ms per tile entry animation
const EXIT_LEAD = 40;      // px — start exit animation before top reaches tile
const GROW_DURATION = 1000;
const SHRINK_DURATION = 1000;
const TILE_SPACING = 16;   // vertical spacing between tile centers

// Hoisted static styles to avoid re-creating per tile per render
const BG_IMAGE = `url(${iceShardsImg})`;
const BG_SIZE = `${FRAME_WIDTH * 7}px ${FRAME_HEIGHT}px`;

interface TilePos {
  x: number; // offset from wall center
  y: number;
  rot: number;
  flipX: boolean;
}

/** Generate deterministic tile positions seeded from bank ID */
const generateTilePositions = (bankId: string, wallWidth: number): TilePos[] => {
  let seed = 0;
  for (let i = 0; i < bankId.length; i++) {
    seed = ((seed << 5) - seed + bankId.charCodeAt(i)) | 0;
  }
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return (seed % 1000) / 1000;
  };

  const tiles: TilePos[] = [];
  const halfWidth = wallWidth / 2;
  for (let y = -FRAME_HEIGHT / 2; y < GAME_DIMENSIONS.HEIGHT; y += TILE_SPACING) {
    tiles.push({
      x: (rand() - 0.5) * halfWidth,
      y: y + (rand() - 0.5) * 20,
      rot: (rand() - 0.5) * 30,
      flipX: rand() > 0.5,
    });
  }
  return tiles;
};

/** Get the sprite frame index (0-6) for a tile, or null if not visible */
const getTileFrame = (
  tileY: number,
  elapsed: number,
  remaining: number
): number | null => {
  const height = GAME_DIMENSIONS.HEIGHT;

  // When did this tile first appear? (based on grow-phase extent reaching it)
  const tileAppearTime = ((tileY + FRAME_HEIGHT) / height) * GROW_DURATION;

  // Not visible yet — grow extent hasn't reached this tile
  if (elapsed < tileAppearTime) return null;

  // Shrink phase: top moves from 0 to HEIGHT
  if (remaining < SHRINK_DURATION) {
    const extentTop = (1 - remaining / SHRINK_DURATION) * height;
    if (tileY + FRAME_HEIGHT / 2 < extentTop) return null;
    const distFromTop = tileY + FRAME_HEIGHT / 2 - extentTop;
    if (distFromTop < EXIT_LEAD) {
      const exitProgress = 1 - distFromTop / EXIT_LEAD;
      return EXIT_START + Math.min(2, Math.floor(exitProgress * 3));
    }
    return MAIN_FRAME;
  }

  // Entry animation — plays full 300ms regardless of grow phase boundary
  const timeSinceAppear = elapsed - tileAppearTime;
  if (timeSinceAppear < ENTRY_DURATION) {
    return Math.min(ENTRY_FRAMES - 1, Math.floor((timeSinceAppear / ENTRY_DURATION) * ENTRY_FRAMES));
  }

  return MAIN_FRAME;
};

interface SnowBankEffectProps {
  snowBank: SnowBankData;
  currentTime: number;
}

const SnowBankEffect: React.FC<SnowBankEffectProps> = ({ snowBank, currentTime }) => {
  const elapsed = currentTime - snowBank.startTime;
  const remaining = snowBank.duration - elapsed;

  if (remaining <= 0) return null;

  const tiles = useMemo(
    () => generateTilePositions(snowBank.id, snowBank.width),
    [snowBank.id, snowBank.width]
  );

  return (
    <div
      className="snow-bank-container"
      style={{ left: snowBank.x, top: 0 }}
    >
      {tiles.map((tile, i) => {
        const frame = getTileFrame(tile.y, elapsed, remaining);
        if (frame === null) return null;
        return (
          <div
            key={i}
            className="snow-bank-tile"
            style={{
              left: tile.x - FRAME_WIDTH / 2,
              top: tile.y,
              width: FRAME_WIDTH,
              height: FRAME_HEIGHT,
              backgroundImage: BG_IMAGE,
              backgroundPosition: `${-frame * FRAME_WIDTH}px 0`,
              backgroundSize: BG_SIZE,
              transform: `rotate(${tile.rot}deg)${tile.flipX ? " scaleX(-1)" : ""}`,
            }}
          />
        );
      })}
    </div>
  );
};

export default SnowBankEffect;
