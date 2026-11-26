import React, { useEffect, useRef } from "react";
import { drawIceBlock, ICE_H, ICE_PX, ICE_W } from "./iceBlockRenderer";
import "./IceBlockEffect.css";

interface IceBlockEffectProps {
  freezeUntil?: number;
  pixelSize?: number; // screen px per art pixel: bigger for tall sprites like cavalry
}

// Pixel ice block over a frozen enemy. Animates only while the enemy is frozen.
const IceBlockEffect: React.FC<IceBlockEffectProps> = ({ freezeUntil, pixelSize = ICE_PX }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const until = useRef(freezeUntil ?? 0);
  const frozen = !!freezeUntil && Date.now() < freezeUntil;

  useEffect(() => {
    until.current = freezeUntil ?? 0;
  }, [freezeUntil]);

  useEffect(() => {
    if (!frozen) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const frozenAt = Date.now();
    let raf = 0;
    const tick = () => {
      drawIceBlock(ctx, Date.now(), frozenAt, until.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [frozen]);

  if (!frozen) return null;
  return (
    <canvas
      ref={canvasRef}
      className="ice-block-effect"
      width={ICE_W}
      height={ICE_H}
      style={{ width: ICE_W * pixelSize, height: ICE_H * pixelSize }}
    />
  );
};

export default IceBlockEffect;
