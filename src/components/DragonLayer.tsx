import React, { useEffect, useRef } from "react";
import type { DragonData } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { drawDragons, DRAGON_H, DRAGON_W } from "./dragonRenderer";

// Every Dragon on one canvas, redrawn each frame from the latest list.
const DragonLayer: React.FC<{ dragons: DragonData[] }> = ({ dragons }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef(dragons);

  useEffect(() => {
    latest.current = dragons;
  }, [dragons]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const tick = () => {
      drawDragons(ctx, latest.current, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={DRAGON_W}
      height={DRAGON_H}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: GAME_DIMENSIONS.WIDTH,
        height: GAME_DIMENSIONS.HEIGHT,
        imageRendering: "pixelated",
        pointerEvents: "none",
        zIndex: 11,
      }}
    />
  );
};

export default DragonLayer;
