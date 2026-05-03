import React from "react";
import type { ConeEffect as ConeEffectType } from "../types/GameState";
import "./ConeEffect.css";

interface ConeEffectProps {
  effect: ConeEffectType;
}

const ConeEffect: React.FC<ConeEffectProps> = ({ effect }) => {
  const r = effect.range;
  const halfSpread = effect.spreadAngle / 2;

  // Build the arc in local space (pointing right from origin)
  const topX = r * Math.cos(-halfSpread);
  const topY = r * Math.sin(-halfSpread);
  const botX = r * Math.cos(halfSpread);
  const botY = r * Math.sin(halfSpread);

  const padding = 2;
  const viewWidth = r + padding;
  const viewHeight = 2 * r * Math.sin(halfSpread) + padding;
  const offsetY = viewHeight / 2;

  const d = [
    `M 0 ${offsetY}`,
    `L ${topX} ${offsetY + topY}`,
    `A ${r} ${r} 0 0 1 ${botX} ${offsetY + botY}`,
    `Z`,
  ].join(" ");

  const rotationDeg = (effect.direction * 180) / Math.PI;

  return (
    <svg
      className="cone-effect"
      style={{
        left: `${effect.originX}px`,
        top: `${effect.originY - offsetY}px`,
        width: `${viewWidth}px`,
        height: `${viewHeight}px`,
        transformOrigin: `0px ${offsetY}px`,
        transform: `rotate(${rotationDeg}deg)`,
      }}
      viewBox={`0 0 ${viewWidth} ${viewHeight}`}
    >
      <defs>
        <radialGradient id={`coneGrad-${effect.id}`} cx="0" cy="50%" r="100%">
          <stop offset="0%" stopColor="rgba(255, 80, 20, 0.7)" />
          <stop offset="100%" stopColor="rgba(255, 40, 0, 0.5)" />
        </radialGradient>
      </defs>
      <path
        d={d}
        fill={`url(#coneGrad-${effect.id})`}
        className="cone-effect-path"
      />
    </svg>
  );
};

export default ConeEffect;
