import React, { useEffect, useRef } from "react";
import type { Arrow } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { createProjectileRenderer, PROJ_H, PROJ_W } from "./projectileRenderer";
import "./ProjectileLayer.css";

// All arrows on one canvas, redrawn every animation frame from the latest list.
const ProjectileLayer: React.FC<{ arrows: Arrow[] }> = ({ arrows }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef(arrows);

  useEffect(() => {
    latest.current = arrows;
  }, [arrows]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const draw = createProjectileRenderer();
    let raf = 0;
    const tick = () => {
      draw(ctx, latest.current, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="projectile-layer"
      width={PROJ_W}
      height={PROJ_H}
      style={{ width: GAME_DIMENSIONS.WIDTH, height: GAME_DIMENSIONS.HEIGHT }}
    />
  );
};

export default ProjectileLayer;
