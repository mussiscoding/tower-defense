import React, { useEffect, useRef } from "react";
import { drawOutlined, madnessOrbPixels } from "./projectileRenderer";
import "./MageCharges.css";

// Charge counters beside a mage, in the same 2-screen-px pixel art as the skills.
const PX = 2;

interface Charge {
  current: number;
  max: number;
}

function useAnimatedCanvas(draw: (ctx: CanvasRenderingContext2D, now: number) => void) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  useEffect(() => {
    drawRef.current = draw;
  }, [draw]);
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const tick = () => {
      drawRef.current(ctx, Date.now());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return canvasRef;
}

// Vine Whip: a vine climbs beside the earth mage as hits charge it, in Vine Whip's colours.
const VINE_W = 9;
const VINE_H = 24;
const LIGHT = "#b8d878";
const MAIN = "#7cb050";
const DARK = "#5a8a3a";
const THORN = "#6a4020";

export const VineCharge: React.FC<{ charge: Charge }> = ({ charge }) => {
  const canvasRef = useAnimatedCanvas((ctx, now) => {
    ctx.clearRect(0, 0, VINE_W, VINE_H);
    const height = Math.round(((VINE_H - 3) * charge.current) / charge.max);
    const px: [number, number, string][] = [];
    // A little mound of earth it grows out of.
    for (let x = 2; x <= 6; x++) px.push([x, VINE_H - 1, THORN]);
    for (let k = 0; k < height; k++) {
      const y = VINE_H - 2 - k;
      const sway = Math.round(1.3 * Math.sin(k / 4 + now / 450) * Math.min(1, k / 6));
      const x = 4 + sway;
      px.push([x, y, LIGHT], [x + 1, y, k % 3 === 0 ? DARK : MAIN]);
      if (k > 2 && k % 5 === 0) {
        const side = (k / 5) % 2 ? -1 : 1;
        const lx = side < 0 ? x - 1 : x + 2;
        px.push([lx, y, MAIN], [lx + side, y - 1, LIGHT]);
      }
      if (k % 7 === 3) px.push([x + 2, y, THORN]);
    }
    drawOutlined(ctx, px, "#1a2a10");
  });

  return <canvas ref={canvasRef} className="vine-charge" width={VINE_W} height={VINE_H} style={{ width: VINE_W * PX, height: VINE_H * PX }} />;
};

// Madness: one orb, the same spinning swirl the Madness arrows fly as, swelling as it charges.
const ORB = 15;
const ORB_MAX_R = 5.5;

export const MadnessCharge: React.FC<{ charge: Charge }> = ({ charge }) => {
  const canvasRef = useAnimatedCanvas((ctx, now) => {
    ctx.clearRect(0, 0, ORB, ORB);
    const fill = charge.current / charge.max;
    const pulse = fill > 0.8 ? 0.4 * Math.sin(now / 90) : 0;
    const r = 1.5 + (ORB_MAX_R - 1.5) * fill + pulse;
    const c = Math.floor(ORB / 2);
    drawOutlined(ctx, madnessOrbPixels(c, c, r, now));
  });

  return <canvas ref={canvasRef} className="madness-charge" width={ORB} height={ORB} style={{ width: ORB * PX, height: ORB * PX }} />;
};
