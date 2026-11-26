import React, { useEffect, useRef } from "react";
import type { GolemData } from "../types/GameState";
import golemSheetUrl from "../assets/golem/Golem_Walk.png";
import { drawGolems, GOLEM_H, GOLEM_W } from "./golemRenderer";

const sheet = new Image();
sheet.src = golemSheetUrl;

// Every Golem on one canvas, redrawn each frame from the latest list.
const GolemLayer: React.FC<{ golems: GolemData[] }> = ({ golems }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef(golems);

  useEffect(() => {
    latest.current = golems;
  }, [golems]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const tick = () => {
      if (sheet.complete) drawGolems(ctx, latest.current, sheet, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={GOLEM_W}
      height={GOLEM_H}
      style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none", zIndex: 8 }}
    />
  );
};

export default GolemLayer;
