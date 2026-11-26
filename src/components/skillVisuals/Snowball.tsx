import React, { useEffect, useRef } from "react";
import type { SkillVisualRendererProps } from "./types";
import { createSnowballRenderer, SNOW_H, SNOW_W } from "./snowballRenderer";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import "../SkillVisual.css";

// Snowball: a growing snowball and its melting track across the field.
const Snowball: React.FC<SkillVisualRendererProps> = ({ visual }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createSnowballRenderer(visual);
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
      width={SNOW_W}
      height={SNOW_H}
      style={{ left: 0, top: 0, width: GAME_DIMENSIONS.WIDTH, height: GAME_DIMENSIONS.HEIGHT }}
    />
  );
};

export default Snowball;
