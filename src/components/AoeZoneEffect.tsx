import React, { useMemo } from "react";
import type { AoeZoneData } from "../types/GameState";
import blizzardImg from "../assets/effects/blizzard.png";
import blizzard2Img from "../assets/effects/blizzard2.png";
import "./AoeZoneEffect.css";

// Blizzard sprite constants (natural pixel sizes)
const BLIZ1_FRAME_W = 16;
const BLIZ1_FRAME_H = 18;
const BLIZ1_FRAMES = 4;
const BLIZ2_FRAME_W = 22;
const BLIZ2_FRAME_H = 11;
const BLIZ2_FRAMES = 2;

// Per-shard animation timing
const FALL_FRAME_MS = 100;
const FALL_DURATION = FALL_FRAME_MS * BLIZ1_FRAMES; // 400ms
const GROUND_FRAME_MS = 120;
const GROUND_DURATION = GROUND_FRAME_MS * BLIZ2_FRAMES; // 240ms — bliz2 frame 0, frame 1
const SHARD_TOTAL = FALL_DURATION + GROUND_DURATION; // 640ms per shard

// Fall offset (starts this far up-left from target)
const FALL_OFFSET_X = 25;
const FALL_OFFSET_Y = 30;

// Shard spawn config
const SHARD_COUNT = 30;
const SPAWN_WINDOW_RATIO = 0.95; // shards spawn in first 95% of duration

const SHARD_SCALE = 1.5;
const SHARD_RADIUS_FILL = 0.85; // shards land within 85% of zone radius

const SHARD_BASE_STYLE: React.CSSProperties = {
  position: "absolute",
  backgroundRepeat: "no-repeat",
  imageRendering: "pixelated",
  transform: `scale(${SHARD_SCALE})`,
  transformOrigin: "top left",
  pointerEvents: "none",
};

interface ShardData {
  targetX: number; // relative to zone center
  targetY: number;
  delay: number; // ms after zone start
}

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function generateShards(zone: AoeZoneData): ShardData[] {
  // Simple hash from zone.id for deterministic randomness
  let hash = 0;
  for (let i = 0; i < zone.id.length; i++) {
    hash = (hash * 31 + zone.id.charCodeAt(i)) | 0;
  }
  const rand = seededRandom(Math.abs(hash) || 1);

  const spawnWindow = zone.duration * SPAWN_WINDOW_RATIO;
  const shards: ShardData[] = [];

  for (let i = 0; i < SHARD_COUNT; i++) {
    // Random point within the zone circle
    const angle = rand() * Math.PI * 2;
    const dist = Math.sqrt(rand()) * zone.radius * SHARD_RADIUS_FILL;
    shards.push({
      targetX: Math.cos(angle) * dist,
      targetY: Math.sin(angle) * dist,
      delay: rand() * spawnWindow,
    });
  }

  // Sort by delay so early ones render first
  shards.sort((a, b) => a.delay - b.delay);
  return shards;
}

interface AoeZoneEffectProps {
  zone: AoeZoneData;
  currentTime: number;
}

const AoeZoneEffect: React.FC<AoeZoneEffectProps> = ({ zone, currentTime }) => {
  const elapsed = currentTime - zone.startTime;
  const remaining = zone.duration - elapsed;

  if (remaining <= 0) return null;

  if (zone.elementType === "ice") {
    return <BlizzardSpriteEffect zone={zone} elapsed={elapsed} />;
  }

  // Fire / other element types: original radial gradient circle
  let opacity = 0.4;
  if (elapsed < 300) {
    opacity = 0.4 * (elapsed / 300);
  } else if (remaining < 500) {
    opacity = 0.4 * (remaining / 500);
  }

  return (
    <div
      className={`aoe-zone-effect aoe-zone-effect--${zone.elementType}`}
      style={{
        left: zone.x - zone.radius,
        top: zone.y - zone.radius,
        width: zone.radius * 2,
        height: zone.radius * 2,
        opacity,
      }}
    />
  );
};

const BlizzardSpriteEffect: React.FC<{
  zone: AoeZoneData;
  elapsed: number;
}> = ({ zone, elapsed }) => {
  const shards = useMemo(() => generateShards(zone), [zone.id]);

  return (
    <>
      {shards.map((shard, i) => {
        const shardElapsed = elapsed - shard.delay;
        if (shardElapsed < 0 || shardElapsed >= SHARD_TOTAL) return null;

        const landX = zone.x + shard.targetX;
        const landY = zone.y + shard.targetY;

        if (shardElapsed < FALL_DURATION) {
          // Falling phase: animate frames 0→1→2→3 while moving down-right
          const progress = shardElapsed / FALL_DURATION;
          const frameIndex = Math.min(
            3,
            Math.floor(shardElapsed / FALL_FRAME_MS),
          );
          const x = landX - FALL_OFFSET_X * (1 - progress);
          const y = landY - FALL_OFFSET_Y * (1 - progress);

          return (
            <div
              key={i}
              style={{
                ...SHARD_BASE_STYLE,
                left: x - (BLIZ1_FRAME_W * SHARD_SCALE) / 2,
                top: y - (BLIZ1_FRAME_H * SHARD_SCALE) / 2,
                width: BLIZ1_FRAME_W,
                height: BLIZ1_FRAME_H,
                backgroundImage: `url(${blizzardImg})`,
                backgroundPosition: `${-frameIndex * BLIZ1_FRAME_W}px 0`,
                backgroundSize: `${BLIZ1_FRAME_W * BLIZ1_FRAMES}px ${BLIZ1_FRAME_H}px`,
              }}
            />
          );
        }

        // Ground hit phase: bliz2 frames at landing point
        const groundElapsed = shardElapsed - FALL_DURATION;
        const bliz2Frame = Math.min(
          1,
          Math.floor(groundElapsed / GROUND_FRAME_MS),
        );

        return (
          <div
            key={i}
            style={{
              ...SHARD_BASE_STYLE,
              left: landX - (BLIZ2_FRAME_W * SHARD_SCALE) / 2,
              top: landY - (BLIZ2_FRAME_H * SHARD_SCALE) / 2,
              width: BLIZ2_FRAME_W,
              height: BLIZ2_FRAME_H,
              backgroundImage: `url(${blizzard2Img})`,
              backgroundPosition: `${-bliz2Frame * BLIZ2_FRAME_W}px 0`,
              backgroundSize: `${BLIZ2_FRAME_W * BLIZ2_FRAMES}px ${BLIZ2_FRAME_H}px`,
            }}
          />
        );
      })}
    </>
  );
};

export default AoeZoneEffect;
