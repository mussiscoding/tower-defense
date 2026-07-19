import React from "react";
import type { SkillVisualRendererProps } from "./types";
import "../SkillVisual.css";

const EarthRocks: React.FC<SkillVisualRendererProps> = ({ visual, progress }) => {
  const r = visual.radius;
  const corners = [
    { x: visual.centerX - r, y: visual.centerY - r },
    { x: visual.centerX + r, y: visual.centerY - r },
    { x: visual.centerX + r, y: visual.centerY + r },
    { x: visual.centerX - r, y: visual.centerY + r },
  ];

  const rocks = corners.map((corner) => {
    const currentX = visual.centerX + (corner.x - visual.centerX) * progress;
    const currentY = visual.centerY + (corner.y - visual.centerY) * progress;
    const angle = Math.atan2(corner.y - visual.centerY, corner.x - visual.centerX) * (180 / Math.PI);
    return { currentX, currentY, angle };
  });

  return (
    <>
      {rocks.map((rock, i) => (
        <div
          key={`${visual.id}-rock-${i}`}
          className="splash-arrow"
          style={
            {
              left: `${rock.currentX}px`,
              top: `${rock.currentY}px`,
              "--arrow-rotation": `${rock.angle}deg`,
              opacity: 1 - progress * 0.5,
            } as React.CSSProperties
          }
        >
          🪨
        </div>
      ))}
    </>
  );
};

export default EarthRocks;
