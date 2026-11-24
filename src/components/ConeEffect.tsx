import React, { useEffect, useRef } from "react";
import type { ConeEffect as ConeEffectType } from "../types/GameState";
import { createFlameBurstRenderer, flameCanvasSize, FLAME_PX } from "./flameBurstRenderer";
import "./ConeEffect.css";

interface ConeEffectProps {
  effect: ConeEffectType;
}

// Flame Burst: a pixel-art fire jet on a canvas centred on the cone's origin.
const ConeEffect: React.FC<ConeEffectProps> = ({ effect }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = flameCanvasSize(effect);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createFlameBurstRenderer(effect);
    let raf = 0;
    const tick = () => {
      draw(ctx, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [effect]);

  const px = size * FLAME_PX;
  return (
    <canvas
      ref={canvasRef}
      className="cone-effect"
      width={size}
      height={size}
      style={{
        left: effect.originX - px / 2,
        top: effect.originY - px / 2,
        width: px,
        height: px,
      }}
    />
  );
};

export default ConeEffect;
