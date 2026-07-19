import React from "react";
import type { SkillVisualRendererProps } from "./types";
import iceShatterSprite from "../../assets/effects/iceShatter.png";
import "../SkillVisual.css";

const FRAMES = 4;

const IceShatter: React.FC<SkillVisualRendererProps> = ({ visual, progress }) => {
  const frameIndex = Math.min(Math.floor(progress * FRAMES), FRAMES - 1);
  const size = visual.radius * 2;
  return (
    <div
      className="splash-ice-shatter"
      style={{
        left: `${visual.centerX - size / 2}px`,
        top: `${visual.centerY - size / 2}px`,
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: `url(${iceShatterSprite})`,
        backgroundSize: `${FRAMES * size}px ${size}px`,
        backgroundPosition: `-${frameIndex * size}px 0`,
        opacity: progress > 0.8 ? 1 - (progress - 0.8) / 0.2 : 1,
      }}
    />
  );
};

export default IceShatter;
