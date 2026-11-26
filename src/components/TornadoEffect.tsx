import React, { useEffect, useRef } from "react";
import type { TornadoData } from "../types/GameState";
import { createTornadoRenderer, TORNADO_BASE_Y, TORNADO_H, TORNADO_PX, TORNADO_W } from "./tornadoRenderer";
import "./TornadoEffect.css";

// Tornado: a pixel funnel on a canvas whose foot sits on the tornado's position.
const TornadoEffect: React.FC<{ tornado: TornadoData }> = ({ tornado }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createTornadoRenderer(tornado);
    let raf = 0;
    const tick = () => {
      draw(ctx, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [tornado]);

  return (
    <canvas
      ref={canvasRef}
      className="tornado-effect"
      width={TORNADO_W}
      height={TORNADO_H}
      style={{
        left: Math.round(tornado.x / TORNADO_PX) * TORNADO_PX - (TORNADO_W * TORNADO_PX) / 2,
        top: Math.round(tornado.y / TORNADO_PX) * TORNADO_PX - TORNADO_BASE_Y * TORNADO_PX,
        width: TORNADO_W * TORNADO_PX,
        height: TORNADO_H * TORNADO_PX,
      }}
    />
  );
};

export default TornadoEffect;
