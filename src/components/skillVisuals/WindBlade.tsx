import React, { useEffect, useRef } from "react";
import type { SkillVisualRendererProps } from "./types";
import { createWindBladeRenderer, bladeCanvasSize, BLADE_PX } from "./windBladeRenderer";
import "../SkillVisual.css";

// Wind Blade: a crescent slash across an executed enemy.
const WindBlade: React.FC<SkillVisualRendererProps> = ({ visual }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = bladeCanvasSize(visual);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createWindBladeRenderer(visual);
    let raf = 0;
    const tick = () => {
      draw(ctx, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [visual]);

  const px = size * BLADE_PX;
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

export default WindBlade;
