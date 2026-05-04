import React from "react";
import type { SplashEffect } from "../types/GameState";
import "./SplashEffect.css";
import iceShatterSprite from "../assets/effects/iceShatter.png";

interface SplashEffectProps {
  effect: SplashEffect;
  currentTime: number;
}

const SplashEffectComponent: React.FC<SplashEffectProps> = ({
  effect,
  currentTime,
}) => {
  const elapsed = currentTime - effect.startTime;
  if (elapsed < 0) return null; // Not started yet (staggered effects)
  const progress = Math.min(elapsed / effect.duration, 1);

  // Early exits for styles that don't need corner/arrow calculations
  if (effect.style === "earthquake") {
    return (
      <div
        className="splash-earthquake-overlay"
        style={{
          opacity: (1 - progress) * 0.4,
        }}
      />
    );
  }

  if (effect.style === "fissure") {
    // Use diagonal length so the line always reaches the edge at any angle
    const gameWidth = effect.width || 800;
    const lineWidth = Math.sqrt(gameWidth * gameWidth + 600 * 600);
    const angleDeg = (effect.angle || 0) * (180 / Math.PI);
    return (
      <div
        className="splash-fissure-line"
        style={{
          left: `${effect.centerX}px`,
          top: `${effect.centerY - effect.radius}px`,
          width: `${lineWidth}px`,
          height: `${effect.radius * 2}px`,
          opacity: 1 - progress,
          transformOrigin: `0% 50%`,
          transform: `rotate(${angleDeg}deg)`,
        }}
      />
    );
  }

  if (effect.style === "mortar") {
    const size = effect.radius * 1.5; // Visual slightly smaller than full splash area
    // Targeting ring contracts from 1.5x to 1x over the first half, then impact fades
    const ringScale = progress < 0.5 ? 1.5 - progress : 1;
    const impactOpacity = progress >= 0.5 ? 1 - (progress - 0.5) / 0.5 : 0;
    const ringOpacity = progress < 0.5 ? 0.6 : 0;
    return (
      <>
        {/* Contracting targeting ring */}
        <div
          className="splash-mortar-ring"
          style={{
            left: `${effect.centerX - (size * ringScale) / 2}px`,
            top: `${effect.centerY - (size * ringScale) / 2}px`,
            width: `${size * ringScale}px`,
            height: `${size * ringScale}px`,
            opacity: ringOpacity,
          }}
        />
        {/* Impact circle */}
        <div
          className="splash-mortar-impact"
          style={{
            left: `${effect.centerX - size / 2}px`,
            top: `${effect.centerY - size / 2}px`,
            width: `${size}px`,
            height: `${size}px`,
            opacity: impactOpacity,
          }}
        />
      </>
    );
  }

  if (effect.style === "ice") {
    const frameCount = 4;
    const frameIndex = Math.min(Math.floor(progress * frameCount), frameCount - 1);
    const size = effect.radius * 2;
    return (
      <div
        className="splash-ice-shatter"
        style={{
          left: `${effect.centerX - size / 2}px`,
          top: `${effect.centerY - size / 2}px`,
          width: `${size}px`,
          height: `${size}px`,
          backgroundImage: `url(${iceShatterSprite})`,
          backgroundSize: `${frameCount * size}px ${size}px`,
          backgroundPosition: `-${frameIndex * size}px 0`,
          opacity: progress > 0.8 ? 1 - (progress - 0.8) / 0.2 : 1,
        }}
      />
    );
  }

  // Earth splash: calculate corner positions and arrow animations
  const visualRadius = effect.radius;
  const corners = [
    { x: effect.centerX - visualRadius, y: effect.centerY - visualRadius },
    { x: effect.centerX + visualRadius, y: effect.centerY - visualRadius },
    { x: effect.centerX + visualRadius, y: effect.centerY + visualRadius },
    { x: effect.centerX - visualRadius, y: effect.centerY + visualRadius },
  ];

  const arrowPositions = corners.map((corner) => {
    const startX = effect.centerX;
    const startY = effect.centerY;
    const endX = corner.x;
    const endY = corner.y;

    const currentX = startX + (endX - startX) * progress;
    const currentY = startY + (endY - startY) * progress;

    const angle = Math.atan2(endY - startY, endX - startX) * (180 / Math.PI);

    return { currentX, currentY, angle };
  });

  return (
    <>
      {arrowPositions.map((arrow, index) => (
        <div
          key={`${effect.id}-arrow-${index}`}
          className="splash-arrow"
          style={
            {
              left: `${arrow.currentX}px`,
              top: `${arrow.currentY}px`,
              "--arrow-rotation": `${arrow.angle}deg`,
              opacity: 1 - progress * 0.5, // Fade out slightly
            } as React.CSSProperties
          }
        >
          🪨
        </div>
      ))}
    </>
  );
};

export default SplashEffectComponent;
