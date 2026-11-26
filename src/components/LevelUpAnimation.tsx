import React, { useEffect, useRef } from "react";
import type { LevelUpAnimation as LevelUpAnimationType } from "../types/GameState";
import { createLevelUpRenderer, LEVEL_H, LEVEL_PX, LEVEL_W } from "./levelUpRenderer";
import "./LevelUpAnimation.css";

interface LevelUpAnimationProps {
  animation: LevelUpAnimationType;
  onComplete: (id: string) => void;
}

// Level-up on a mage: a pixel light column and orbiting stars. x/y is the mage's feet.
const LevelUpAnimation: React.FC<LevelUpAnimationProps> = ({ animation, onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => onComplete(animation.id), animation.duration);
    return () => clearTimeout(timer);
  }, [animation.id, animation.duration, onComplete]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createLevelUpRenderer(animation);
    let raf = 0;
    const tick = () => {
      draw(ctx, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animation]);

  return (
    <canvas
      ref={canvasRef}
      className="level-up-animation"
      width={LEVEL_W}
      height={LEVEL_H}
      style={{
        left: animation.x - (LEVEL_W * LEVEL_PX) / 2,
        top: animation.y - (LEVEL_H - 14) * LEVEL_PX,
        width: LEVEL_W * LEVEL_PX,
        height: LEVEL_H * LEVEL_PX,
      }}
    />
  );
};

export default LevelUpAnimation;
