import React, { useEffect, useRef } from "react";
import type { SkillVisualRendererProps } from "./types";
import { createBoulderRenderer, BOULDER_H, BOULDER_W } from "./boulderRenderer";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import "../SkillVisual.css";

// Rolling Boulder: a boulder and its fading path across the field.
const Boulder: React.FC<SkillVisualRendererProps> = ({ visual }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createBoulderRenderer(visual);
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
      width={BOULDER_W}
      height={BOULDER_H}
      style={{ left: 0, top: 0, width: GAME_DIMENSIONS.WIDTH, height: GAME_DIMENSIONS.HEIGHT }}
    />
  );
};

export default Boulder;
