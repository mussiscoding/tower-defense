import React, { useEffect, useRef } from "react";
import type { VortexData } from "../types/GameState";
import { createVortexRenderer, vortexCanvasSize, VORTEX_PX } from "./vortexRenderer";
import "./VortexEffect.css";

// Vortex: a pixel whirlwind on a canvas centred on the vortex.
const VortexEffect: React.FC<{ vortex: VortexData }> = ({ vortex }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = vortexCanvasSize(vortex);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createVortexRenderer(vortex);
    let raf = 0;
    const tick = () => {
      draw(ctx, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [vortex]);

  const px = size * VORTEX_PX;
  return (
    <canvas
      ref={canvasRef}
      className="vortex-effect"
      width={size}
      height={size}
      style={{ left: vortex.centerX - px / 2, top: vortex.centerY - px / 2, width: px, height: px }}
    />
  );
};

export default VortexEffect;
