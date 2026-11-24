import React, { useEffect, useRef } from "react";
import type { SkillVisualRendererProps } from "./types";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { createVineWhipRenderer, VINE_H, VINE_W } from "./vineWhipRenderer";
import "../SkillVisual.css";

// Vine Whip ("fissure" style): a canvas over the field with its own animation loop.
const Fissure: React.FC<SkillVisualRendererProps> = ({ visual }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createVineWhipRenderer(visual);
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
      className="vine-whip"
      width={VINE_W}
      height={VINE_H}
      style={{ width: GAME_DIMENSIONS.WIDTH, height: GAME_DIMENSIONS.HEIGHT }}
    />
  );
};

export default Fissure;
