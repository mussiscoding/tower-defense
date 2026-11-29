import React, { useEffect, useRef } from "react";
import type { Defender, EchoState } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { drawEcho, ECHO_H, ECHO_W } from "./echoRenderer";

// Echo's window on one canvas, redrawn each frame from the latest state.
const EchoLayer: React.FC<{ echo: EchoState; defenders: Defender[] }> = ({ echo, defenders }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ echo, defenders });

  useEffect(() => {
    latest.current = { echo, defenders };
  }, [echo, defenders]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const tick = () => {
      drawEcho(ctx, latest.current.echo, latest.current.defenders, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={ECHO_W}
      height={ECHO_H}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: GAME_DIMENSIONS.WIDTH,
        height: GAME_DIMENSIONS.HEIGHT,
        imageRendering: "pixelated",
        pointerEvents: "none",
        zIndex: 21,
      }}
    />
  );
};

export default EchoLayer;
