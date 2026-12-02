import React, { useEffect, useRef } from "react";
import type { Enemy } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { CARGO_H, CARGO_W, drawSnowballCargo } from "./snowballCargoRenderer";

// What's poking out of a Snowball, on one canvas over the ball, redrawn each frame.
const SnowballCargoLayer: React.FC<{ enemies: Enemy[] }> = ({ enemies }) => {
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
      drawSnowballCargo(ctx, latest.current, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={CARGO_W}
      height={CARGO_H}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: GAME_DIMENSIONS.WIDTH,
        height: GAME_DIMENSIONS.HEIGHT,
        imageRendering: "pixelated",
        pointerEvents: "none",
        zIndex: 16, // over the snowball (skill visuals are 15)
      }}
    />
  );
};

export default SnowballCargoLayer;
