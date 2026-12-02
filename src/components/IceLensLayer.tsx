import React, { useEffect, useRef } from "react";
import type { IceLensState } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { drawIceLens, LENS_H, LENS_W } from "./iceLensRenderer";

// The Ice Lens on one canvas, redrawn each frame from the latest state.
const IceLensLayer: React.FC<{ lens: IceLensState }> = ({ lens }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef(lens);

  useEffect(() => {
    latest.current = lens;
  }, [lens]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const tick = () => {
      drawIceLens(ctx, latest.current, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={LENS_W}
      height={LENS_H}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: GAME_DIMENSIONS.WIDTH,
        height: GAME_DIMENSIONS.HEIGHT,
        imageRendering: "pixelated",
        pointerEvents: "none",
        zIndex: 14, // under the projectiles, so shards fly out over it
      }}
    />
  );
};

export default IceLensLayer;
