import React, { useEffect, useRef } from "react";
import { drawOutlined, madnessOrbPixels } from "./projectileRenderer";
import "./MageCharges.css";
import { MAGE_BODY, MAGE_FEET, MAGE_FRAME_LEFT } from "../constants/mageLayout";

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

  // Grows out of the ground just left of the mage's frame.
  const style = { left: MAGE_FRAME_LEFT - VINE_W * PX + 4, top: MAGE_FEET.y - VINE_H * PX + 1, width: VINE_W * PX, height: VINE_H * PX };
  return <canvas ref={canvasRef} className="vine-charge" width={VINE_W} height={VINE_H} style={style} />;
};

// Madness: one small orb per 2 crits circling on the mage's left; the sixth
// completes the ring, and the six fire as the Madness arrows.
const ORB_RING = 6;
// Fill the six positions round the ring opposite-first so it stays balanced: 1, 4, 2, 5, 3, 6.
const FILL_ORDER = [0, 3, 1, 4, 2, 5];
const RING = 23; // canvas, art px
const RING_R = 7.5;

export const MadnessCharge: React.FC<{ charge: Charge }> = ({ charge }) => {
  const canvasRef = useAnimatedCanvas((ctx, now) => {
    ctx.clearRect(0, 0, RING, RING);
    const orbs = Math.min(ORB_RING, Math.floor((charge.current * ORB_RING) / charge.max));
    const c = Math.floor(RING / 2);
    for (let i = 0; i < orbs; i++) {
      const a = now / 700 + (FILL_ORDER[i] / ORB_RING) * Math.PI * 2;
      drawOutlined(ctx, madnessOrbPixels(Math.round(c + Math.cos(a) * RING_R), Math.round(c + Math.sin(a) * RING_R), 2.6, now + i * 90));
    }
  });

  // Circles at body height, just left of the mage's frame.
  const style = { left: MAGE_FRAME_LEFT - RING * PX + 6, top: MAGE_BODY.y - (RING * PX) / 2, width: RING * PX, height: RING * PX };
  return <canvas ref={canvasRef} className="madness-charge" width={RING} height={RING} style={style} />;
};
