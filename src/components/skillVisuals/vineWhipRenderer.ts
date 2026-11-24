import type { SkillVisual } from "../../types/GameState";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";

// Pixel-art Vine Whip, drawn over the whole field at 2 screen px per art pixel
// so the vine's pixels stay axis-aligned at any angle.
export const VINE_PX = 2;
export const VINE_W = GAME_DIMENSIONS.WIDTH / VINE_PX;
export const VINE_H = GAME_DIMENSIONS.HEIGHT / VINE_PX;
export const VINE_DURATION = 750;

const EXTEND_MS = 140;
const RETRACT_START = 480;

// Brighter than the grass so the vine reads against the field.
const OUTLINE = "#1a2a10";
const LIGHT = "#b8d878";
const MAIN = "#7cb050";
const DARK = "#5a8a3a";
const THORN = "#6a4020";
const CRACK = "#2a1a0c";
const DIRT = ["#6a4020", "#8a6030", "#3a2010"];

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
}

export function createVineWhipRenderer(visual: SkillVisual) {
  const ox = visual.centerX / VINE_PX;
  const oy = visual.centerY / VINE_PX;
  const a = visual.angle ?? 0;
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const nx = -dy;
  const ny = dx;
  const length = Math.hypot(VINE_W, VINE_H);

  // Seeded jitter for the ground crack so it doesn't shimmer frame to frame.
  let seed = Math.floor(visual.startTime) % 100000;
  const rand = () => ((seed = (seed * 16807) % 2147483647) % 1000) / 1000;
  const crack = Array.from({ length: Math.ceil(length) }, () => Math.round((rand() - 0.5) * 2.4));
  const leaves: { s: number; side: number; dropped: boolean }[] = [];
  for (let s = 14, side = 1; s < length; s += 13 + rand() * 8, side = -side) {
    leaves.push({ s, side, dropped: false });
  }

  const bits: Bit[] = [];
  let last = 0;
  let rootBurst = false;

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = now - visual.startTime;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    ctx.clearRect(0, 0, VINE_W, VINE_H);
    if (t < 0 || t > VINE_DURATION) return;

    let tip: number;
    if (t < EXTEND_MS) tip = length * (1 - (1 - t / EXTEND_MS) ** 3);
    else if (t < RETRACT_START) tip = length;
    else tip = length * (1 - ((t - RETRACT_START) / (VINE_DURATION - RETRACT_START)) ** 2);

    // Whip ripple travelling outward, dying away; the root stays anchored.
    const amp = 6 * Math.max(0, 1 - t / RETRACT_START);
    const wave = (s: number) => amp * Math.min(1, s / 30) * Math.sin(s / 10 - t / 30);
    // Thick at the root, tapering towards the tip.
    const half = (s: number) => Math.max(1, Math.round(3 - (2 * s) / length));
    const at = (s: number, off: number) => {
      const w = wave(s) + off;
      return [Math.round(ox + dx * s + nx * w), Math.round(oy + dy * s + ny * w)];
    };

    // Torn earth along the vine's path, fading as the vine retracts.
    ctx.globalAlpha = Math.min(1, 1.6 - t / VINE_DURATION);
    for (let s = 3; s < Math.min(tip, length); s += 1) {
      const j = crack[Math.floor(s)];
      const off = half(s) + 3 + j;
      const [x, y] = [ox + dx * s + nx * off, oy + dy * s + ny * off];
      ctx.fillStyle = CRACK;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
      ctx.fillRect(Math.round(x + nx), Math.round(y + ny), 1, 1);
      ctx.fillStyle = THORN;
      ctx.fillRect(Math.round(x + nx * 2), Math.round(y + ny * 2), 1, 1);
    }
    ctx.globalAlpha = 1;

    // Vine body: lit edge on top, shadowed underneath, inside a dark outline.
    const body = new Map<string, string>();
    for (let s = 0; s < tip; s += 0.5) {
      const h = half(s);
      for (let off = -h; off <= h; off++) {
        const [x, y] = at(s, off);
        body.set(`${x},${y}`, off === -h ? LIGHT : off === h ? DARK : MAIN);
      }
    }
    // Thorns on the underside, leaves alternating sides.
    const extra = new Map<string, string>();
    for (let s = 6; s < tip - 2; s += 9) {
      const h = half(s);
      extra.set(at(s, h + 1).join(","), THORN);
      extra.set(at(s + 1, h + 2).join(","), THORN);
    }
    for (const leaf of leaves) {
      if (leaf.s > tip) {
        if (t > RETRACT_START && !leaf.dropped) {
          leaf.dropped = true;
          for (let k = 0; k < 3; k++) {
            const [x, y] = at(leaf.s + k, leaf.side * (half(leaf.s) + 2));
            bits.push({ x, y, vx: (Math.random() - 0.5) * 24, vy: -12 + Math.random() * 8, age: 0, life: 0.7, color: k ? MAIN : LIGHT });
          }
        }
        continue;
      }
      // Leaf: 6 long, up to 3 wide, pointing along the vine.
      const base = half(leaf.s) + 1;
      const widths = [1, 2, 3, 3, 2, 1];
      widths.forEach((w, i) => {
        for (let j = 0; j < w; j++) {
          const [x, y] = at(leaf.s + i, leaf.side * (base + j));
          extra.set(`${x},${y}`, j === w - 1 && i > 1 ? LIGHT : MAIN);
        }
      });
    }
    const all = new Map([...body, ...extra]);
    ctx.fillStyle = OUTLINE;
    for (const key of all.keys()) {
      const [x, y] = key.split(",").map(Number);
      for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!all.has(`${x + ex},${y + ey}`)) ctx.fillRect(x + ex, y + ey, 1, 1);
      }
    }
    for (const [key, col] of all) {
      const [x, y] = key.split(",").map(Number);
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }

    // Dirt bursting up where the vine leaves the ground.
    if (!rootBurst) {
      rootBurst = true;
      for (let i = 0; i < 14; i++) {
        bits.push({
          x: ox, y: oy, vx: (Math.random() - 0.5) * 50 + dx * 20, vy: -20 - Math.random() * 30,
          age: 0, life: 0.5 + Math.random() * 0.3, color: DIRT[i % DIRT.length],
        });
      }
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.age += dt;
      b.vy += 120 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.age > b.life) {
        bits.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = 1 - (b.age / b.life) ** 2;
      ctx.fillStyle = b.color;
      ctx.fillRect(Math.round(b.x), Math.round(b.y), 1, 1);
    }
    ctx.globalAlpha = 1;
  };
}
