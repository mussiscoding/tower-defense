import React, { useEffect, useRef } from "react";
import type { PhoenixData } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { drawPhoenix, PHX_H, PHX_W } from "./phoenixRenderer";

// The Phoenix egg cycle on one canvas, redrawn each frame from the latest state.
const PhoenixLayer: React.FC<{ phoenix: PhoenixData }> = ({ phoenix }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef(phoenix);

  useEffect(() => {
    latest.current = phoenix;
  }, [phoenix]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const tick = () => {
      drawPhoenix(ctx, latest.current, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={PHX_W}
      height={PHX_H}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: GAME_DIMENSIONS.WIDTH,
        height: GAME_DIMENSIONS.HEIGHT,
        imageRendering: "pixelated",
        pointerEvents: "none",
        zIndex: 9,
      }}
    />
  );
};

export default PhoenixLayer;
