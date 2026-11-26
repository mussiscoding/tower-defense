import type { SkillVisual } from "../../types/GameState";

// Pixel-art Rubble: rock chunks burst out of the hit across the splash radius,
// hop and land, with a puff of dust. 2 screen px per art pixel, canvas centred
// on the hit.
export const RUBBLE_PX = 2;
export const RUBBLE_DURATION = 450;
const PAD = 6;

const ROCK = ["#c8ccd8", "#a0a4b0", "#4a4e58"];
const DIRT = ["#8a6030", "#6a4020", "#3a2010"];
const OUTLINE = "#1a1010";

/** A rock chunk: rounded outline, lit top-left corner, shadowed bottom-right. */
export function drawChunk(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, colors: string[]) {
  ctx.fillStyle = OUTLINE;
  ctx.fillRect(x - 1, y, s + 2, s);
  ctx.fillRect(x, y - 1, s, s + 2);
  ctx.fillStyle = colors[1];
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = colors[0];
  ctx.fillRect(x, y, 1, 1);
  ctx.fillStyle = colors[2];
  ctx.fillRect(x + s - 1, y + s - 1, 1, 1);
}

export const rubbleCanvasSize = (visual: SkillVisual) => 2 * (Math.ceil(visual.radius / RUBBLE_PX) + PAD);

interface Chunk {
  ang: number;
  dist: number;
  hop: number;
  size: number;
  colors: string[];
}

export function createRubbleRenderer(visual: SkillVisual) {
  const size = rubbleCanvasSize(visual);
  const c = size / 2;
  const reach = visual.radius / RUBBLE_PX;
  const chunks: Chunk[] = Array.from({ length: 9 }, (_, i) => ({
    ang: (i / 9) * Math.PI * 2 + Math.random() * 0.5,
    dist: reach * (0.55 + Math.random() * 0.45),
    hop: 5 + Math.random() * 6,
    size: i % 3 === 0 ? 3 : 2,
    colors: i % 2 ? ROCK : DIRT,
  }));
  const grit = Array.from({ length: 14 }, () => ({
    ang: Math.random() * Math.PI * 2,
    dist: reach * (0.3 + Math.random() * 0.7),
    color: DIRT[Math.floor(Math.random() * 2)],
  }));

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = (now - visual.startTime) / RUBBLE_DURATION;
    ctx.clearRect(0, 0, size, size);
    if (t < 0 || t > 1) return;

    // Dust puff: a squashed ring spreading from the hit.
    const ring = reach * 0.25 + reach * 0.6 * Math.sqrt(t);
    ctx.globalAlpha = 0.6 * (1 - t);
    ctx.fillStyle = "#8a6030";
    for (let a = 0; a < Math.PI * 2; a += 0.9 / ring) {
      ctx.fillRect(Math.round(c + Math.cos(a) * ring), Math.round(c + Math.sin(a) * ring * 0.6), 1, 1);
    }

    // Grit sprays out flat and fades.
    ctx.globalAlpha = 1 - t;
    for (const g of grit) {
      const d = g.dist * Math.min(1, t * 1.6);
      ctx.fillStyle = g.color;
      ctx.fillRect(Math.round(c + Math.cos(g.ang) * d), Math.round(c + Math.sin(g.ang) * d * 0.6), 1, 1);
    }
    ctx.globalAlpha = 1;

    // Chunks hop outward and land, fading once down.
    for (const ch of chunks) {
      const p = Math.min(1, t * 1.4);
      const d = ch.dist * (1 - (1 - p) ** 2);
      const z = ch.hop * 4 * p * (1 - p);
      const x = Math.round(c + Math.cos(ch.ang) * d);
      const y = Math.round(c + Math.sin(ch.ang) * d * 0.6 - z);
      ctx.globalAlpha = t < 0.75 ? 1 : (1 - t) / 0.25;
      drawChunk(ctx, x, y, ch.size, ch.colors);
    }
    ctx.globalAlpha = 1;
  };
}
