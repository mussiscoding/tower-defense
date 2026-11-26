import React, { useEffect, useRef } from "react";
import type { SkillVisualRendererProps } from "./types";
import { createRubbleRenderer, rubbleCanvasSize, RUBBLE_PX } from "./rubbleRenderer";
import "../SkillVisual.css";

// Rubble splash: pixel rock chunks bursting out of the hit.
const EarthRocks: React.FC<SkillVisualRendererProps> = ({ visual }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = rubbleCanvasSize(visual);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createRubbleRenderer(visual);
    let raf = 0;
    const tick = () => {
      draw(ctx, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [visual]);

  const px = size * RUBBLE_PX;
  return (
    <canvas
      ref={canvasRef}
      className="pixel-skill-visual"
      width={size}
      height={size}
      style={{ left: visual.centerX - px / 2, top: visual.centerY - px / 2, width: px, height: px }}
    />
  );
};

export default EarthRocks;
