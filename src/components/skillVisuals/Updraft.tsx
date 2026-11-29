import React, { useEffect, useRef } from "react";
import type { SkillVisualRendererProps } from "./types";
import { updraftCanvasSize, UPDRAFT_PX, createUpdraftRenderer } from "./updraftRenderer";
import "../SkillVisual.css";

// Updraft: the whirl that lifts the enemies and the slam as they land.
const Updraft: React.FC<SkillVisualRendererProps> = ({ visual }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { w, above, below } = updraftCanvasSize(visual);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createUpdraftRenderer(visual);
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
      width={w}
      height={above + below}
      style={{
        left: visual.centerX - (w * UPDRAFT_PX) / 2,
        top: visual.centerY - above * UPDRAFT_PX,
        width: w * UPDRAFT_PX,
        height: (above + below) * UPDRAFT_PX,
      }}
    />
  );
};

export default Updraft;
