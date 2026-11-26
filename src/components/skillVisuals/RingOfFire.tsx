import React, { useEffect, useRef } from "react";
import type { SkillVisualRendererProps } from "./types";
import { createRingOfFireRenderer, ringCanvasSize, RING_PX } from "./ringOfFireRenderer";
import "../SkillVisual.css";

// Ring of Fire: rings of flame bopping outwards from the cast.
const RingOfFire: React.FC<SkillVisualRendererProps> = ({ visual }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = ringCanvasSize(visual);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createRingOfFireRenderer(visual);
    let raf = 0;
    const tick = () => {
      draw(ctx, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [visual]);

  const px = size * RING_PX;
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

export default RingOfFire;
