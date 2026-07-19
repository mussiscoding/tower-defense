import React from "react";
import type { SkillVisualRendererProps } from "./types";
import FallingShards, { type FallingShardsSpec } from "./FallingShards";
import blizzardImg from "../../assets/effects/blizzard.png";
import blizzard2Img from "../../assets/effects/blizzard2.png";

const SPEC: FallingShardsSpec = {
  fallSprite: blizzardImg,
  fallFrameW: 16,
  fallFrameH: 18,
  fallFrames: 4,
  fallFrameMs: 100,
  groundSprite: blizzard2Img,
  groundFrameW: 22,
  groundFrameH: 11,
  groundFrames: 2,
  groundFrameMs: 120,
  fallOffsetX: 25,
  fallOffsetY: 30,
  shardCount: 30,
  shardScale: 1.5,
};

const Blizzard: React.FC<SkillVisualRendererProps> = ({ visual, elapsed }) => (
  <FallingShards visual={visual} elapsed={elapsed} spec={SPEC} />
);

export default Blizzard;
