import React from "react";
import type { SkillVisual } from "../../types/GameState";

export const SHARD_BASE_STYLE: React.CSSProperties = {
  position: "absolute",
  backgroundRepeat: "no-repeat",
  imageRendering: "pixelated",
  transformOrigin: "top left",
  pointerEvents: "none",
};

export interface ShardData {
  targetX: number; // relative to visual center
  targetY: number;
  delay: number; // ms after visual start
}

const SHARD_RADIUS_FILL = 0.85;
const SPAWN_WINDOW_RATIO = 0.95;

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Deterministic shard placement seeded by visual.id. */
export function generateShards(visual: SkillVisual, count: number): ShardData[] {
  let hash = 0;
  for (let i = 0; i < visual.id.length; i++) {
    hash = (hash * 31 + visual.id.charCodeAt(i)) | 0;
  }
  const rand = seededRandom(Math.abs(hash) || 1);

  const spawnWindow = visual.duration * SPAWN_WINDOW_RATIO;
  const shards: ShardData[] = [];

  for (let i = 0; i < count; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * visual.radius * SHARD_RADIUS_FILL;
    shards.push({
      targetX: Math.cos(angle) * dist,
      targetY: Math.sin(angle) * dist,
      delay: rand() * spawnWindow,
    });
  }

  shards.sort((a, b) => a.delay - b.delay);
  return shards;
}
