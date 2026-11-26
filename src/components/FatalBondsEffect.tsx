import React, { useEffect, useRef } from "react";
import type { Enemy } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { BOND_H, BOND_W, drawFatalBonds } from "./fatalBondsRenderer";

// Fatal Bonds chains on one canvas over the field, redrawn each frame from the latest enemies.
const FatalBondsEffect: React.FC<{ enemies: Enemy[] }> = ({ enemies }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef(enemies);

  useEffect(() => {
    latest.current = enemies;
  }, [enemies]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const tick = () => {
      drawFatalBonds(ctx, latest.current, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={BOND_W}
      height={BOND_H}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: GAME_DIMENSIONS.WIDTH,
        height: GAME_DIMENSIONS.HEIGHT,
        imageRendering: "pixelated",
        pointerEvents: "none",
        zIndex: 5,
      }}
    />
  );
};

export default FatalBondsEffect;
