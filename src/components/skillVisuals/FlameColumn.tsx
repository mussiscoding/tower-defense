import React, { useEffect, useRef } from "react";
import type { SkillVisualRendererProps } from "./types";
import { columnCanvasSize, COLUMN_PX, createFlameColumnRenderer } from "./flameColumnRenderer";
import "../SkillVisual.css";

// Flame Column: a scorch circle winds up, then a pillar of fire erupts from it.
const FlameColumn: React.FC<SkillVisualRendererProps> = ({ visual }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { w, above, below } = columnCanvasSize(visual);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createFlameColumnRenderer(visual);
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
        left: visual.centerX - (w * COLUMN_PX) / 2,
        top: visual.centerY - above * COLUMN_PX,
        width: w * COLUMN_PX,
        height: (above + below) * COLUMN_PX,
      }}
    />
  );
};

export default FlameColumn;
