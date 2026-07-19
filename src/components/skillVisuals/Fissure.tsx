import React from "react";
import type { SkillVisualRendererProps } from "./types";
import "../SkillVisual.css";

const Fissure: React.FC<SkillVisualRendererProps> = ({ visual, progress }) => {
  const gameWidth = visual.width || 800;
  // Diagonal length so the line reaches the edge at any angle
  const lineWidth = Math.sqrt(gameWidth * gameWidth + 600 * 600);
  const angleDeg = (visual.angle || 0) * (180 / Math.PI);
  return (
    <div
      className="splash-fissure-line"
      style={{
        left: `${visual.centerX}px`,
        top: `${visual.centerY - visual.radius}px`,
        width: `${lineWidth}px`,
        height: `${visual.radius * 2}px`,
        opacity: 1 - progress,
        transformOrigin: `0% 50%`,
        transform: `rotate(${angleDeg}deg)`,
      }}
    />
  );
};

export default Fissure;
