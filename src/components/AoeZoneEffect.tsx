import React from "react";
import type { AoeZoneData } from "../types/GameState";
import "./AoeZoneEffect.css";

interface AoeZoneEffectProps {
  zone: AoeZoneData;
  currentTime: number;
}

const AoeZoneEffect: React.FC<AoeZoneEffectProps> = ({ zone, currentTime }) => {
  const elapsed = currentTime - zone.startTime;
  const remaining = zone.duration - elapsed;

  if (remaining <= 0) return null;

  // Fade in over first 300ms, fade out over last 500ms
  let opacity = 0.4;
  if (elapsed < 300) {
    opacity = 0.4 * (elapsed / 300);
  } else if (remaining < 500) {
    opacity = 0.4 * (remaining / 500);
  }

  return (
    <div
      className={`aoe-zone-effect aoe-zone-effect--${zone.elementType}`}
      style={{
        left: zone.x - zone.radius,
        top: zone.y - zone.radius,
        width: zone.radius * 2,
        height: zone.radius * 2,
        opacity,
      }}
    />
  );
};

export default AoeZoneEffect;
