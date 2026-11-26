import React, { useEffect, useRef } from "react";
import type { SkillVisualRendererProps } from "./types";
import { createGustRenderer, GUST_H, GUST_W } from "./gustRenderer";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import "../SkillVisual.css";

// Gust: a wall of wind sweeping the whole field.
const Gust: React.FC<SkillVisualRendererProps> = ({ visual }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createGustRenderer(visual);
    let raf = 0;
    const tick = () => {
      draw(ctx, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [visual]);

  return (
    <canvas
      ref={canvasRef}
      className="pixel-skill-visual"
      width={GUST_W}
      height={GUST_H}
      style={{ left: 0, top: 0, width: GAME_DIMENSIONS.WIDTH, height: GAME_DIMENSIONS.HEIGHT }}
    />
  );
};

export default Gust;
