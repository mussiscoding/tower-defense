import React from "react";
import type { LandMineData } from "../types/GameState";
import landminesImg from "../assets/effects/landmines2.png";

const FRAME_SIZE = 25;
const TOTAL_FRAMES = 5;
const IDLE_FRAME_DURATION = 300; // ms per idle frame
const EXPLOSION_FRAME_DURATION = 80; // ms per explosion frame

const BG_IMAGE = `url(${landminesImg})`;
const BG_SIZE = `${FRAME_SIZE * TOTAL_FRAMES}px ${FRAME_SIZE}px`;

interface LandMineEffectProps {
  mine: LandMineData;
  currentTime: number;
}

const LandMineEffect: React.FC<LandMineEffectProps> = ({ mine, currentTime }) => {
  let frameIndex: number;

  if (mine.detonatedTime !== undefined) {
    // Explosion: frames 2-4 (0-indexed), 3 explosion frames
    const elapsed = currentTime - mine.detonatedTime;
    const explosionFrame = Math.min(2, Math.floor(elapsed / EXPLOSION_FRAME_DURATION));
    frameIndex = 2 + explosionFrame;
  } else {
    // Idle: alternate frames 0 and 1 (1-indexed frames 1-2)
    const elapsed = currentTime - mine.plantedTime;
    frameIndex = Math.floor(elapsed / IDLE_FRAME_DURATION) % 2;
  }

  return (
    <div
      style={{
        position: "absolute",
        left: mine.x - FRAME_SIZE / 2,
        top: mine.y - FRAME_SIZE / 2,
        width: FRAME_SIZE,
        height: FRAME_SIZE,
        backgroundImage: BG_IMAGE,
        backgroundPosition: `${-frameIndex * FRAME_SIZE}px 0`,
        backgroundSize: BG_SIZE,
        backgroundRepeat: "no-repeat",
        pointerEvents: "none",
      }}
    />
  );
};

export default LandMineEffect;
