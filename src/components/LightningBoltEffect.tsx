import { useEffect, useRef } from "react";
import type { LightningBoltData } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { BOLT_H, BOLT_W, createLightningRenderer } from "./lightningRenderer";

// Lightning Bolt: charge-up and strike on a field-sized pixel canvas.
const LightningBoltEffect = ({ bolt }: { bolt: LightningBoltData }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createLightningRenderer(bolt);
    let raf = 0;
    const tick = () => {
      draw(ctx, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [bolt]);

  return (
    <canvas
      ref={canvasRef}
      width={BOLT_W}
      height={BOLT_H}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: GAME_DIMENSIONS.WIDTH,
        height: GAME_DIMENSIONS.HEIGHT,
        imageRendering: "pixelated",
        pointerEvents: "none",
        zIndex: 20,
      }}
    />
  );
};

export default LightningBoltEffect;
