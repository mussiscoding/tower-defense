import React, { useEffect, useRef } from "react";
import type { Enemy } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { drawEnemyStatus, STATUS_H, STATUS_W } from "./enemyStatusRenderer";

// Madness orbits for every enemy on one canvas, redrawn each frame from the latest list.
const EnemyStatusLayer: React.FC<{ enemies: Enemy[] }> = ({ enemies }) => {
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
      drawEnemyStatus(ctx, latest.current, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={STATUS_W}
      height={STATUS_H}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: GAME_DIMENSIONS.WIDTH,
        height: GAME_DIMENSIONS.HEIGHT,
        imageRendering: "pixelated",
        pointerEvents: "none",
        zIndex: 6,
      }}
    />
  );
};

export default EnemyStatusLayer;
