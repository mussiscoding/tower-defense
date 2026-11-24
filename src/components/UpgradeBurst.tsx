import React, { useEffect, useRef } from "react";
import type { UpgradeAnimation } from "../types/GameState";
import { createUpgradeBurstRenderer, BURST_PX, BURST_SIZE } from "./upgradeBurstRenderer";
import "./UpgradeBurst.css";

interface UpgradeBurstProps {
  animation: UpgradeAnimation;
  onComplete: (id: string) => void;
}

// Power-up on the mage after buying an upgrade.
const UpgradeBurst: React.FC<UpgradeBurstProps> = ({ animation, onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => onComplete(animation.id), animation.duration);
    return () => clearTimeout(timer);
  }, [animation.id, animation.duration, onComplete]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createUpgradeBurstRenderer(animation);
    let raf = 0;
    const tick = () => {
      draw(ctx, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animation]);

  const px = BURST_SIZE * BURST_PX;
  return (
    <canvas
      ref={canvasRef}
      className="upgrade-burst"
      width={BURST_SIZE}
      height={BURST_SIZE}
      style={{ left: animation.mageX - px / 2, top: animation.mageY - px / 2, width: px, height: px }}
    />
  );
};

export default UpgradeBurst;
