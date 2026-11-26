import React, { useEffect, useRef } from "react";
import type { LandMineData } from "../types/GameState";
import { SKILL_BASE_VALUES } from "../data/allSkills";
import { drawSporeTrap, sporeCanvasSize, SPORE_PX } from "./sporeTrapRenderer";

// Spore Trap: a pixel spore pod on a canvas centred on the trap.
const LandMineEffect: React.FC<{ mine: LandMineData }> = ({ mine }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = sporeCanvasSize(mine);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const tick = () => {
      drawSporeTrap(ctx, mine, Date.now(), SKILL_BASE_VALUES.LAND_MINE_EXPLOSION_DURATION);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mine]);

  const px = size * SPORE_PX;
  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{
        position: "absolute",
        left: mine.x - px / 2,
        top: mine.y - px / 2,
        width: px,
        height: px,
        imageRendering: "pixelated",
        pointerEvents: "none",
      }}
    />
  );
};

export default LandMineEffect;
