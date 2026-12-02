import React, { useEffect, useRef } from "react";
import type { ThrallData } from "../types/GameState";
import { drawFrozenDead, THRALL_H, THRALL_W } from "./frozenDeadRenderer";

// Every Frozen Dead thrall on one canvas, redrawn each frame from the latest list.
const FrozenDeadLayer: React.FC<{ thralls: ThrallData[] }> = ({ thralls }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef(thralls);

  useEffect(() => {
    latest.current = thralls;
  }, [thralls]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const tick = () => {
      drawFrozenDead(ctx, latest.current, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={THRALL_W}
      height={THRALL_H}
      style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none", zIndex: 8 }}
    />
  );
};

export default FrozenDeadLayer;
