import React from "react";
import type { SkillVisualRendererProps } from "./types";
import FallingShards, { type FallingShardsSpec } from "./FallingShards";
import fire2Img from "../../assets/effects/fire2.png";
import fire3Img from "../../assets/effects/fire3.png";

const SPEC: FallingShardsSpec = {
  fallSprite: fire2Img,
  fallFrameW: 24,
  fallFrameH: 24,
  fallFrames: 4,
  fallFrameMs: 80,
  groundSprite: fire3Img,
  groundFrameW: 28,
  groundFrameH: 27,
  groundFrames: 4,
  groundFrameMs: 100,
  fallOffsetX: 20,
  fallOffsetY: 28,
  shardCount: 25,
  shardScale: 1.4,
};

const Firestorm: React.FC<SkillVisualRendererProps> = ({ visual, elapsed }) => (
  <FallingShards visual={visual} elapsed={elapsed} spec={SPEC} />
);

export default Firestorm;
