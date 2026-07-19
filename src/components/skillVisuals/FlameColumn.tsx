import React from "react";
import type { SkillVisualRendererProps } from "./types";
import flameColumnSprite from "../../assets/effects/flameColumn.png";
import "../SkillVisual.css";

const FRAMES = 5;

const FlameColumn: React.FC<SkillVisualRendererProps> = ({ visual, progress }) => {
  const frameIndex = Math.min(Math.floor(progress * FRAMES), FRAMES - 1);
  const size = visual.radius * 3;
  return (
    <div
      className="splash-flame-column"
      style={{
        left: `${visual.centerX - size / 2}px`,
        top: `${visual.centerY - size * 0.75}px`,
        width: `${size}px`,
        height: `${size}px`,
        backgroundImage: `url(${flameColumnSprite})`,
        backgroundSize: `${FRAMES * size}px ${size}px`,
        backgroundPosition: `-${frameIndex * size}px 0`,
      }}
    />
  );
};

export default FlameColumn;
