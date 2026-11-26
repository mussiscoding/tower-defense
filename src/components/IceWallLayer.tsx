import React, { useEffect, useRef } from "react";
import type { IceWallData } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { drawIceWalls, WALL_H, WALL_W } from "./iceWallRenderer";

// Every Ice Wall on one canvas, redrawn each frame from the latest list.
const IceWallLayer: React.FC<{ walls: IceWallData[] }> = ({ walls }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef(walls);

  useEffect(() => {
    latest.current = walls;
  }, [walls]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const tick = () => {
      drawIceWalls(ctx, latest.current, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={WALL_W}
      height={WALL_H}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: GAME_DIMENSIONS.WIDTH,
        height: GAME_DIMENSIONS.HEIGHT,
        imageRendering: "pixelated",
        pointerEvents: "none",
        zIndex: 7,
      }}
    />
  );
};

export default IceWallLayer;
