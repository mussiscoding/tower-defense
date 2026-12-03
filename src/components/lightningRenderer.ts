import type { LightningBoltData } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { SKILL_BASE_VALUES } from "../data/allSkills";

// Pixel-art Lightning Bolt: a crackling ball gathers at the fire mage's staff,
// then a jagged forked bolt strikes the target with a double flicker. Drawn over
// the whole field at 2 screen px per art pixel.
export const BOLT_PX = 2;
export const BOLT_W = GAME_DIMENSIONS.WIDTH / BOLT_PX;
export const BOLT_H = GAME_DIMENSIONS.HEIGHT / BOLT_PX;


const CORE = "#ffffff";
const INNER = "#a6f2ff";
const GLOW = "#3ccfff";
const DEEP = "#2a7fd0";

type Pt = [number, number];

const rand = (seed: number) => {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) % 10000) / 10000;
};

/**
 * Jagged path from a to b by midpoint displacement. `broad` sets the first
 * split's swing (keep it low for a straight-ish strike); `rough` the finer zigzags.
 */
function jag(a: Pt, b: Pt, rough: number, r: () => number, depth = 5, broad = rough): Pt[] {
  if (depth === 0) return [a, b];
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nx = -(b[1] - a[1]) / (len || 1);
  const ny = (b[0] - a[0]) / (len || 1);
  const off = (r() - 0.5) * broad * len;
  const m: Pt = [mx + nx * off, my + ny * off];
  return [...jag(a, m, rough, r, depth - 1).slice(0, -1), ...jag(m, b, rough, r, depth - 1)];
}

// Layers as [colour, left/top reach, width, height] around each path pixel. The
// main bolt has a deep-blue shadow on its underside only, so it's 4 pixels thick.
const MAIN: [string, number, number, number][] = [[DEEP, -1, 3, 4], [GLOW, -1, 3, 3], [CORE, 0, 1, 1]];
const FORK: [string, number, number, number][] = [[GLOW, -1, 3, 3], [INNER, 0, 1, 1]];

function drawPath(ctx: CanvasRenderingContext2D, pts: Pt[], thick: boolean) {
  for (const [color, o, w, h] of thick ? MAIN : FORK) {
    ctx.fillStyle = color;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
      for (let s = 0; s <= steps; s++) {
        const x = Math.round(x0 + ((x1 - x0) * s) / steps);
        const y = Math.round(y0 + ((y1 - y0) * s) / steps);
        ctx.fillRect(x + o, y + o, w, h);
      }
    }
  }
}

export function createLightningRenderer(bolt: LightningBoltData) {
  const sx = bolt.sourceX / BOLT_PX;
  const sy = bolt.sourceY / BOLT_PX;
  const tx = bolt.targetX / BOLT_PX;
  const ty = bolt.targetY / BOLT_PX;
  const chargeMs = bolt.duration * SKILL_BASE_VALUES.FIRE_LIGHTNING_CHARGE_FRACTION;
  const strikeMs = bolt.duration - chargeMs;

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = now - bolt.startTime;
    ctx.clearRect(0, 0, BOLT_W, BOLT_H);
    if (t < 0 || t > bolt.duration) return;

    if (t < chargeMs) {
      // Charge: an orb gathering at the staff, with a soft halo, a short arc or
      // two crawling over it, and motes of light drawn into it. Brightens and
      // pulses just before it strikes.
      const p = t / chargeMs;
      const r = rand(Math.floor(t / 110) * 31 + 7);
      const radius = 1.5 + 2 * p;
      const pulse = p > 0.85 && Math.floor(t / 60) % 2 === 0;

      ctx.globalAlpha = 0.35 + 0.25 * p;
      ctx.fillStyle = GLOW;
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * Math.PI * 2;
        ctx.fillRect(Math.round(sx + Math.cos(a) * (radius + 1.5)), Math.round(sy + Math.sin(a) * (radius + 1.5)), 1, 1);
      }
      ctx.globalAlpha = 1;
      for (let dy = -Math.ceil(radius); dy <= Math.ceil(radius); dy++) {
        for (let dx = -Math.ceil(radius); dx <= Math.ceil(radius); dx++) {
          const d = Math.hypot(dx, dy);
          if (d > radius) continue;
          ctx.fillStyle = pulse || d < radius * 0.5 ? CORE : d < radius * 0.85 ? INNER : GLOW;
          ctx.fillRect(Math.round(sx + dx), Math.round(sy + dy), 1, 1);
        }
      }

      // Short arcs hugging the orb: thin, and only a step or two past its edge.
      ctx.fillStyle = INNER;
      for (let i = 0; i < 1 + Math.floor(p * 2); i++) {
        const a = r() * Math.PI * 2;
        const pts = jag([sx + Math.cos(a) * radius * 0.6, sy + Math.sin(a) * radius * 0.6], [sx + Math.cos(a + 0.6) * (radius + 2), sy + Math.sin(a + 0.6) * (radius + 2)], 0.6, r, 2);
        for (const [x, y] of pts) ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      }

      // Motes drifting in from around it.
      for (let i = 0; i < 6; i++) {
        const q = (t / 600 + i / 6) % 1;
        const a = (i / 6) * Math.PI * 2 + i * 1.7;
        const d = radius + 1 + (1 - q) * 9;
        ctx.globalAlpha = q;
        ctx.fillStyle = i % 2 ? CORE : INNER;
        ctx.fillRect(Math.round(sx + Math.cos(a) * d), Math.round(sy + Math.sin(a) * d), 1, 1);
      }
      ctx.globalAlpha = 1;
      return;
    }

    // Strike: on, a split-second off, on again, then fading out.
    const s = t - chargeMs;
    const visible = s < 70 || (s > 110 && s < strikeMs);
    if (!visible) return;
    ctx.globalAlpha = s < 220 ? 1 : Math.max(0, 1 - (s - 220) / (strikeMs - 220));
    const r = rand(Math.floor(t / 45) * 97 + 3); // the bolt re-forms every 45ms
    const main = jag([sx, sy], [tx, ty], 0.3, r, 6, 0.08);
    // A couple of forks breaking off the main bolt.
    for (let i = 0; i < 3; i++) {
      const from = main[Math.floor(main.length * (0.25 + r() * 0.55))];
      const a = Math.atan2(ty - sy, tx - sx) + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6);
      const len = 8 + r() * 18;
      drawPath(ctx, jag(from, [from[0] + Math.cos(a) * len, from[1] + Math.sin(a) * len], 0.45, r, 3), false);
    }
    drawPath(ctx, main, true);

    // Impact at the target: a flash, then sparks flying out.
    if (s < 90) {
      for (let d = 0; d <= 6; d++) {
        ctx.fillStyle = d < 3 ? CORE : INNER;
        for (let a = 0; a < Math.PI * 2; a += 0.4 / Math.max(1, d)) ctx.fillRect(Math.round(tx + Math.cos(a) * d), Math.round(ty + Math.sin(a) * d), 1, 1);
      }
    }
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + r() * 0.3;
      const d = 3 + (s / strikeMs) * 16 * (0.6 + r() * 0.4);
      ctx.fillStyle = i % 3 ? INNER : CORE;
      ctx.fillRect(Math.round(tx + Math.cos(a) * d), Math.round(ty + Math.sin(a) * d * 0.7), 1, 1);
    }
    ctx.globalAlpha = 1;
  };
}
