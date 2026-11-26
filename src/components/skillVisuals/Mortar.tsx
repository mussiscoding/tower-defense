import React, { useEffect, useRef } from "react";
import type { SkillVisualRendererProps } from "./types";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { createRockfallRenderer, ROCK_H, ROCK_W } from "./rockfallRenderer";
import "../SkillVisual.css";

// Rockfall: a boulder lobbed from the earth mage onto the target, on a field-sized canvas.
const Mortar: React.FC<SkillVisualRendererProps> = ({ visual }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createRockfallRenderer(visual);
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
      width={ROCK_W}
      height={ROCK_H}
      style={{ left: 0, top: 0, width: GAME_DIMENSIONS.WIDTH, height: GAME_DIMENSIONS.HEIGHT }}
    />
  );
};

export default Mortar;
