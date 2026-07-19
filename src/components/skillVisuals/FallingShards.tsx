import React, { useMemo } from "react";
import type { SkillVisual } from "../../types/GameState";
import { generateShards, SHARD_BASE_STYLE } from "./shards";

export interface FallingShardsSpec {
  fallSprite: string;
  fallFrameW: number;
  fallFrameH: number;
  fallFrames: number;
  fallFrameMs: number;
  groundSprite: string;
  groundFrameW: number;
  groundFrameH: number;
  groundFrames: number;
  groundFrameMs: number;
  fallOffsetX: number;
  fallOffsetY: number;
  shardCount: number;
  shardScale: number;
}

interface Props {
  visual: SkillVisual;
  elapsed: number;
  spec: FallingShardsSpec;
}

const FallingShards: React.FC<Props> = ({ visual, elapsed, spec }) => {
  const shards = useMemo(() => generateShards(visual, spec.shardCount), [visual.id, spec.shardCount]);

  const fallDuration = spec.fallFrameMs * spec.fallFrames;
  const groundDuration = spec.groundFrameMs * spec.groundFrames;
  const totalDuration = fallDuration + groundDuration;
  const transform = `scale(${spec.shardScale})`;
  const fallBgImage = `url(${spec.fallSprite})`;
  const fallBgSize = `${spec.fallFrameW * spec.fallFrames}px ${spec.fallFrameH}px`;
  const groundBgImage = `url(${spec.groundSprite})`;
  const groundBgSize = `${spec.groundFrameW * spec.groundFrames}px ${spec.groundFrameH}px`;

  return (
    <>
      {shards.map((shard, i) => {
        const shardElapsed = elapsed - shard.delay;
        if (shardElapsed < 0 || shardElapsed >= totalDuration) return null;

        const landX = visual.centerX + shard.targetX;
        const landY = visual.centerY + shard.targetY;

        if (shardElapsed < fallDuration) {
          const p = shardElapsed / fallDuration;
          const frameIndex = Math.min(spec.fallFrames - 1, Math.floor(shardElapsed / spec.fallFrameMs));
          const x = landX - spec.fallOffsetX * (1 - p);
          const y = landY - spec.fallOffsetY * (1 - p);
          return (
            <div
              key={i}
              style={{
                ...SHARD_BASE_STYLE,
                left: x - (spec.fallFrameW * spec.shardScale) / 2,
                top: y - (spec.fallFrameH * spec.shardScale) / 2,
                width: spec.fallFrameW,
                height: spec.fallFrameH,
                transform,
                backgroundImage: fallBgImage,
                backgroundPosition: `${-frameIndex * spec.fallFrameW}px 0`,
                backgroundSize: fallBgSize,
              }}
            />
          );
        }

        const groundElapsed = shardElapsed - fallDuration;
        const frame = Math.min(spec.groundFrames - 1, Math.floor(groundElapsed / spec.groundFrameMs));
        return (
          <div
            key={i}
            style={{
              ...SHARD_BASE_STYLE,
              left: landX - (spec.groundFrameW * spec.shardScale) / 2,
              top: landY - (spec.groundFrameH * spec.shardScale) / 2,
              width: spec.groundFrameW,
              height: spec.groundFrameH,
              transform,
              backgroundImage: groundBgImage,
              backgroundPosition: `${-frame * spec.groundFrameW}px 0`,
              backgroundSize: groundBgSize,
            }}
          />
        );
      })}
    </>
  );
};

export default FallingShards;
