import type { IceWallData } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { ICE_WALL_HALF, ICE_WALL_SHATTER_MS } from "../utils/gameLogic/iceWall";

// Pixel-art Ice Wall: a full-height wall of faceted ice blocks rises from the
// ground, cracks spread across it as it wears down, chips fly off while enemies
// press against it, and it bursts into shards when it breaks. One field canvas
// for every wall, 2 screen px per art pixel.
export const WALL_PX = 2;
export const WALL_W = GAME_DIMENSIONS.WIDTH / WALL_PX;
export const WALL_H = GAME_DIMENSIONS.HEIGHT / WALL_PX;

const RISE_MS = 250;
const BLOCK = 10; // art px per block row
const CRACKS = 24;
const OUTLINE = "#22306a";
const ICE = { light: "#ffffff", top: "#dceaf8", face: "#bfe0ff", shade: "#6fa8e8", seam: "#8cbce8" };

const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0) / 4294967296;
};
const rnd = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// Each wall's cracks, made once: short jagged lines running in from the side the enemies hit.
const crackCache = new Map<string, [number, number][][]>();
function cracksFor(wall: IceWallData, half: number) {
  let cracks = crackCache.get(wall.id);
  if (cracks) return cracks;
  const seed = hash(wall.id);
  cracks = [];
  for (let k = 0; k < CRACKS; k++) {
    let x = half - 1;
    let y = Math.floor(rnd(seed, k) * WALL_H);
    const line: [number, number][] = [];
    const len = 6 + Math.floor(rnd(k, seed) * 12);
    for (let i = 0; i < len; i++) {
      line.push([x, y]);
      x -= rnd(k, i) < 0.6 ? 1 : 0;
      y += rnd(i, k + seed) < 0.5 ? -1 : 1;
      if (x < -half + 1) break;
    }
    cracks.push(line);
  }
  crackCache.set(wall.id, cracks);
  return cracks;
}

export function drawIceWalls(ctx: CanvasRenderingContext2D, walls: IceWallData[], now: number) {
  ctx.clearRect(0, 0, WALL_W, WALL_H);
  for (const id of crackCache.keys()) if (!walls.some((w) => w.id === id)) crackCache.delete(id);

  for (const wall of walls) {
    const cx = Math.round(wall.x / WALL_PX);
    const half = ICE_WALL_HALF / WALL_PX;
    const seed = hash(wall.id);

    if (wall.brokenAt !== undefined) {
      drawShatter(ctx, cx, half, now - wall.brokenAt, seed);
      continue;
    }

    const rise = Math.min(1, (now - wall.startTime) / RISE_MS);
    const top = Math.round(WALL_H * (1 - rise));

    // The blocks: lit top edge and left side, shaded right side, seams between.
    for (let y = top; y < WALL_H; y++) {
      const row = Math.floor(y / BLOCK);
      const inRow = y % BLOCK;
      // Staggered brick seams, like a laid wall of ice blocks.
      const seams = row % 2 ? [-4, 5] : [0];
      for (let dx = -half; dx < half; dx++) {
        let c: string;
        if (dx === -half || dx === half - 1) c = OUTLINE;
        else if (inRow === 0) c = ICE.seam;
        else if (inRow === 1) c = ICE.top;
        else if (seams.includes(dx)) c = ICE.seam;
        else if (seams.includes(dx - 1)) c = ICE.top;
        else if (dx <= -half + 2) c = inRow < 4 ? ICE.light : ICE.top;
        else if (dx >= half - 3) c = ICE.shade;
        else c = ICE.face;
        ctx.fillStyle = c;
        ctx.fillRect(cx + dx, y, 1, 1);
      }
    }
    // A glint running down the left edge.
    ctx.fillStyle = ICE.light;
    for (let y = top; y < WALL_H; y += 7) ctx.fillRect(cx - half + 1, y + (Math.floor(now / 120) % 7), 1, 2);
    // Jagged crystal tips while it's still rising.
    if (rise < 1) {
      for (let dx = -half; dx < half; dx++) {
        const tip = Math.floor(rnd(dx, seed) * 4);
        ctx.fillStyle = dx === -half || dx === half - 1 ? OUTLINE : ICE.light;
        ctx.fillRect(cx + dx, top - tip, 1, tip);
      }
    }

    // Cracks spread as it wears.
    const worn = 1 - Math.max(0, wall.hp) / wall.maxHp;
    const shown = Math.floor(worn * worn * CRACKS * 1.15); // few at first, spreading fast near the end
    const cracks = cracksFor(wall, half);
    for (let k = 0; k < Math.min(shown, cracks.length); k++) {
      for (const [x, y] of cracks[k]) {
        if (y < top) continue;
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(cx + x, y, 1, 1);
        ctx.fillStyle = ICE.light;
        ctx.fillRect(cx + x - 1, y, 1, 1);
      }
    }

    // Chips flying off the face while enemies press against it.
    const chips = Math.min(16, wall.pressing * 3);
    for (let k = 0; k < chips; k++) {
      const p = (now / 400 + k / chips) % 1;
      const y0 = rnd(seed + k, Math.floor(now / 400 + k / chips)) * WALL_H;
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = k % 2 ? ICE.light : ICE.face;
      ctx.fillRect(Math.round(cx + half + p * 10), Math.round(y0 - Math.sin(p * Math.PI) * 6), 2, 1);
    }
    ctx.globalAlpha = 1;
  }
}

function drawShatter(ctx: CanvasRenderingContext2D, cx: number, half: number, age: number, seed: number) {
  const p = age / ICE_WALL_SHATTER_MS;
  if (p >= 1) return;
  // A white flash as it goes.
  if (age < 80) {
    ctx.globalAlpha = 1 - age / 80;
    ctx.fillStyle = ICE.light;
    ctx.fillRect(cx - half - 2, 0, half * 2 + 4, WALL_H);
  }
  // Shards burst out, mostly over the crowd behind it, and fall.
  for (let k = 0; k < 70; k++) {
    const y0 = rnd(seed, k) * WALL_H;
    const vx = (rnd(k, seed) < 0.8 ? 1 : -0.6) * (10 + rnd(k, 2) * 30);
    const vy = -6 - rnd(k, 3) * 12;
    const x = Math.round(cx + (rnd(k, 4) - 0.5) * half * 2 + vx * p);
    const y = Math.round(y0 + vy * p + 30 * p * p);
    const big = k % 4 === 0;
    ctx.globalAlpha = 1 - p * p;
    ctx.fillStyle = ICE.shade;
    ctx.fillRect(x + 1, y + 1, big ? 3 : 2, big ? 2 : 1);
    ctx.fillStyle = k % 3 ? ICE.face : ICE.light;
    ctx.fillRect(x, y, big ? 3 : 2, big ? 2 : 1);
    ctx.fillStyle = ICE.light;
    ctx.fillRect(x, y, 1, 1);
  }
  ctx.globalAlpha = 1;
}
