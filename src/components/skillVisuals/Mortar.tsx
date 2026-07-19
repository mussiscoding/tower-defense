import React from "react";
import type { SkillVisualRendererProps } from "./types";
import "../SkillVisual.css";

const Mortar: React.FC<SkillVisualRendererProps> = ({ visual, progress }) => {
  const size = visual.radius * 1.5;
  // Ring contracts through the first half, then impact circle fades in the second
  const ringScale = progress < 0.5 ? 1.5 - progress : 1;
  const impactOpacity = progress >= 0.5 ? 1 - (progress - 0.5) / 0.5 : 0;
  const ringOpacity = progress < 0.5 ? 0.6 : 0;
  return (
    <>
      <div
        className="splash-mortar-ring"
        style={{
          left: `${visual.centerX - (size * ringScale) / 2}px`,
          top: `${visual.centerY - (size * ringScale) / 2}px`,
          width: `${size * ringScale}px`,
          height: `${size * ringScale}px`,
          opacity: ringOpacity,
        }}
      />
      <div
        className="splash-mortar-impact"
        style={{
          left: `${visual.centerX - size / 2}px`,
          top: `${visual.centerY - size / 2}px`,
          width: `${size}px`,
          height: `${size}px`,
          opacity: impactOpacity,
        }}
      />
    </>
  );
};

export default Mortar;
