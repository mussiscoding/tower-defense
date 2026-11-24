import React, { useEffect, useRef } from "react";
import type { SnowBankData } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { createSnowBankRenderer, SNOW_CANVAS_W, SNOW_PX } from "./snowBankRenderer";
import "./SnowBankEffect.css";

interface SnowBankEffectProps {
  snowBank: SnowBankData;
}

const SnowBankEffect: React.FC<SnowBankEffectProps> = ({ snowBank }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createSnowBankRenderer(snowBank);
    let raf = 0;
    const tick = () => {
      draw(ctx, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [snowBank]);

  return (
    <canvas
      ref={canvasRef}
      className="snow-bank"
      width={SNOW_CANVAS_W}
      height={GAME_DIMENSIONS.HEIGHT / SNOW_PX}
      style={{
        left: snowBank.x - (SNOW_CANVAS_W * SNOW_PX) / 2,
        width: SNOW_CANVAS_W * SNOW_PX,
        height: GAME_DIMENSIONS.HEIGHT,
      }}
    />
  );
};

export default SnowBankEffect;
