import React from "react";
import type { TornadoData } from "../types/GameState";
import "./TornadoEffect.css";

interface TornadoEffectProps {
  tornado: TornadoData;
  currentTime: number;
}

const TornadoEffect: React.FC<TornadoEffectProps> = ({ tornado, currentTime }) => {
  const remaining = Math.max(0, tornado.duration - (currentTime - tornado.startTime));

  if (remaining <= 0) return null;

  // Fade out in the last 2 seconds
  const opacity = remaining < 2000 ? remaining / 2000 : 1;

  return (
    <div
      className="tornado-effect"
      style={{
        left: tornado.x - 32,
        top: tornado.y - 32,
        opacity,
      }}
    >
      <div className="tornado-sprite" />
    </div>
  );
};

export default TornadoEffect;
