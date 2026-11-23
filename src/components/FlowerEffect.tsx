import React from "react";
import type { FlowerData } from "../types/GameState";
import flowerSheet from "../assets/effects/corpse_bloom.png";
import { SKILL_BASE_VALUES } from "../data/allSkills";

const FRAME_SIZE = 64;
const TOTAL_FRAMES = 4;
const FRAME_IDLE = 0;
const FRAME_RECOIL = 1;
const FRAME_RETURN = 2;
const FRAME_SHOOT = 3;

// The 64x64 frame has 20px of transparent padding above and below the flower
// content — measured. The rise/sink animation shifts and clips only the
// visible-content range so the flower stops moving the instant it's fully in
// view (no floating past the final resting position).
const CONTENT_TOP_PADDING = 20;
const CONTENT_BOTTOM_PADDING = 20;
const CONTENT_HEIGHT = FRAME_SIZE - CONTENT_TOP_PADDING - CONTENT_BOTTOM_PADDING;
const RISE_HIDDEN_MAX = CONTENT_HEIGHT + CONTENT_BOTTOM_PADDING;
const RISE_HIDDEN_MIN = CONTENT_TOP_PADDING;

const BG_IMAGE = `url(${flowerSheet})`;
const BG_SIZE = `${FRAME_SIZE * TOTAL_FRAMES}px ${FRAME_SIZE}px`;

interface FlowerEffectProps {
  flower: FlowerData;
  currentTime: number;
}

const FlowerEffect: React.FC<FlowerEffectProps> = ({ flower, currentTime }) => {
  const spawnMs = SKILL_BASE_VALUES.CORPSE_BLOOM_SPAWN_MS;
  const wiltMs = SKILL_BASE_VALUES.CORPSE_BLOOM_WILT_MS;
  const windup = SKILL_BASE_VALUES.CORPSE_BLOOM_WINDUP_MS;

  let frame = FRAME_IDLE;
  if (flower.attackStartedAt !== undefined) {
    const elapsed = currentTime - flower.attackStartedAt;
    if (elapsed < windup / 2) frame = FRAME_RECOIL;
    else if (elapsed < windup) frame = FRAME_RETURN;
    else frame = FRAME_SHOOT;
  }

  let hiddenPx = RISE_HIDDEN_MIN;
  if (flower.wiltStartedAt !== undefined) {
    const p = Math.min(1, (currentTime - flower.wiltStartedAt) / wiltMs);
    hiddenPx = RISE_HIDDEN_MIN + p * (RISE_HIDDEN_MAX - RISE_HIDDEN_MIN);
  } else {
    const spawnElapsed = currentTime - flower.spawnedAt;
    if (spawnElapsed < spawnMs) {
      const p = spawnElapsed / spawnMs;
      hiddenPx = RISE_HIDDEN_MAX - p * (RISE_HIDDEN_MAX - RISE_HIDDEN_MIN);
    }
  }

  const baseTop = flower.y - FRAME_SIZE / 2 - CONTENT_TOP_PADDING;

  return (
    <div
      style={{
        position: "absolute",
        left: flower.x - FRAME_SIZE / 2,
        top: baseTop,
        width: FRAME_SIZE,
        height: FRAME_SIZE,
        backgroundImage: BG_IMAGE,
        backgroundPosition: `${-frame * FRAME_SIZE}px 0`,
        backgroundSize: BG_SIZE,
        backgroundRepeat: "no-repeat",
        pointerEvents: "none",
        transform: `translateY(${hiddenPx}px)`,
        clipPath: `inset(0 0 ${hiddenPx}px 0)`,
      }}
    />
  );
};

export default FlowerEffect;
