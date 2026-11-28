import type { PhoenixData } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { sweepFront } from "../utils/gameLogic/sweepFront";
import { phoenixDirection } from "../utils/gameLogic/phoenix";
import { SKILL_BASE_VALUES } from "../data/allSkills";

// Pixel-art Phoenix: an egg at the top or bottom middle of the field takes in
// flame souls from kills, growing, glowing, cracking and shaking until it
// bursts; the phoenix dives the length of the field (seen from above, wings
// spread) to the other end, a wall of fire washing over the whole width behind
// it, then bursts into ash that settles into a new egg there. One field
// canvas, 2 screen px per art pixel. Timings come from the skill data, the
// same ones the logic (phoenix.ts) uses, so the hits land as it passes.
export const PHX_PX = 2;
export const PHX_W = GAME_DIMENSIONS.WIDTH / PHX_PX;
export const PHX_H = GAME_DIMENSIONS.HEIGHT / PHX_PX;

const {
  FIRE_PHOENIX_SOUL_MS: SOUL_MS,
  FIRE_PHOENIX_HATCH_MS: HATCH_MS,
  FIRE_PHOENIX_FLIGHT_MS: FLIGHT_MS,
  FIRE_PHOENIX_REBIRTH_MS: REBIRTH_MS,
} = SKILL_BASE_VALUES;

/** Where the egg sits, in screen px (centre of its base). */
export const phoenixEggPos = (side: PhoenixData["side"]) => ({
  x: (GAME_DIMENSIONS.CASTLE_WIDTH + GAME_DIMENSIONS.WIDTH) / 2,
  y: side === "top" ? 86 : GAME_DIMENSIONS.HEIGHT - 14, // the top egg sits below the HUD pills
});

const OUTLINE = "#5a120c";
const RAMP = ["#5a120c", "#d83a1a", "#ff8a1a", "#ffcc00", "#ffe680", "#ffffff"];
const ASH = ["#4a4e58", "#747886", "#a0a4b0"];

const rnd = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const px = (ctx: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

export function drawPhoenix(ctx: CanvasRenderingContext2D, p: PhoenixData, now: number) {
  ctx.clearRect(0, 0, PHX_W, PHX_H);
  const egg = phoenixEggPos(p.side);
  const ex = egg.x / PHX_PX;
  const ey = egg.y / PHX_PX;

  if (p.flightStart !== undefined && now >= p.flightStart) {
    drawFlight(ctx, p, now);
    return;
  }
  if (p.rebornAt !== undefined && now < p.rebornAt + REBIRTH_MS) {
    drawRebirth(ctx, ex, ey, (now - p.rebornAt) / REBIRTH_MS, now);
    return;
  }

  const charge = Math.min(1, p.souls / p.soulsNeeded);
  const hatch = p.hatchAt !== undefined ? (now - p.hatchAt) / HATCH_MS : 0;
  drawNest(ctx, ex, ey, now);
  if (hatch < 0.6) {
    // Shaking harder as it fills, and wildly while it hatches.
    const shake = hatch > 0 ? Math.round(Math.sin(now / 25) * 1.5) : charge > 0.8 ? (Math.floor(now / 90) % 2 ? 1 : -1) * (Math.floor(now / 700) % 3 === 0 ? 1 : 0) : 0;
    drawEgg(ctx, ex + shake, ey, charge, hatch > 0 ? 1 : charge, now);
  }
  if (hatch > 0.55) drawBurst(ctx, ex, ey - 8, (hatch - 0.55) / 0.45);

  // Souls flying in: little flames arcing up and over to the egg.
  for (const s of p.incoming) {
    const t = (now - s.startTime) / SOUL_MS;
    if (t < 0 || t > 1) continue;
    const fx = s.fromX / PHX_PX;
    const fy = s.fromY / PHX_PX;
    const tx = ex;
    const ty = ey - 9;
    for (let k = 0; k < 6; k++) {
      const q = Math.max(0, t - k * 0.035);
      const x = fx + (tx - fx) * q;
      const y = fy + (ty - fy) * q - Math.sin(q * Math.PI) * 30;
      const size = k === 0 ? 3 : k < 3 ? 2 : 1;
      px(ctx, x - size / 2, y - size / 2, RAMP[Math.max(1, 5 - k)], size, size);
    }
    // A bright flicker at the head of each soul.
    if (Math.floor(now / 70) % 2) {
      const x = fx + (tx - fx) * t;
      const y = fy + (ty - fy) * t - Math.sin(t * Math.PI) * 30;
      px(ctx, x - 1, y - 2, "#ffffff");
    }
  }
}

function drawNest(ctx: CanvasRenderingContext2D, ex: number, ey: number, now: number) {
  for (let i = -8; i <= 8; i++) {
    const h = 2 - Math.floor(Math.abs(i) / 4);
    for (let j = 0; j < h; j++) px(ctx, ex + i, ey - j, ASH[(i + j + 8) % 3]);
  }
  // Embers glowing in the ash.
  for (let k = 0; k < 4; k++) if (Math.sin(now / 200 + k * 2) > 0) px(ctx, ex - 6 + k * 4, ey - 1, RAMP[2 + (k % 2)]);
}

/** The egg: outlined, lit from the upper left, flame bands, cracks leaking light as it fills. */
function drawEgg(ctx: CanvasRenderingContext2D, ex: number, ey: number, charge: number, cracks: number, now: number) {
  const w = 4 + charge * 2.5;
  const h = 6 + charge * 3.5;
  const cy = ey - h - 1;
  // A warm glow around it, pulsing faster as it fills.
  const glow = 0.15 + 0.25 * charge * (0.6 + 0.4 * Math.sin(now / (300 - 180 * charge)));
  ctx.globalAlpha = glow;
  for (let dy = -h - 4; dy <= h + 4; dy++) {
    for (let dx = -w - 4; dx <= w + 4; dx++) {
      if ((dx / (w + 4)) ** 2 + (dy / (h + 4)) ** 2 <= 1 && (dx + dy) % 2 === 0) px(ctx, ex + dx, cy + dy, RAMP[3]);
    }
  }
  ctx.globalAlpha = 1;
  for (let dy = -Math.ceil(h) - 1; dy <= Math.ceil(h) + 1; dy++) {
    for (let dx = -Math.ceil(w) - 1; dx <= Math.ceil(w) + 1; dx++) {
      // Egg shape: narrower at the top.
      const ww = w * (dy < 0 ? 0.85 + 0.15 * (1 + dy / h) : 1);
      const d = (dx / ww) ** 2 + (dy / h) ** 2;
      if (d > 1.18) continue;
      if (d > 0.9) {
        px(ctx, ex + dx, cy + dy, OUTLINE);
        continue;
      }
      const lit = (-dx / ww - dy / h) * 0.7;
      const band = Math.sin(dy * 0.9 + dx * 0.4) > 0.75; // flame-shaped markings
      const c = lit > 0.55 ? RAMP[4] : lit > 0 ? (band ? RAMP[2] : RAMP[3]) : lit > -0.55 ? (band ? RAMP[1] : RAMP[2]) : RAMP[1];
      px(ctx, ex + dx, cy + dy, c);
    }
  }
  // Cracks spreading from the top as it fills, light leaking through.
  const crackLen = Math.floor(Math.max(0, cracks - 0.55) / 0.45 * 9);
  let x = ex;
  let y = cy - h + 1;
  for (let i = 0; i < crackLen; i++) {
    px(ctx, x, y, OUTLINE);
    px(ctx, x + 1, y, RAMP[5]);
    y += 1;
    x += i % 3 === 0 ? 1 : i % 3 === 1 ? -1 : 0;
  }
}

/** The shell bursting: a flash, shell pieces flying, sparks. */
function drawBurst(ctx: CanvasRenderingContext2D, ex: number, ey: number, t: number) {
  const r = 4 + t * 26;
  ctx.globalAlpha = 1 - t;
  for (let a = 0; a < Math.PI * 2; a += 0.12) px(ctx, ex + Math.cos(a) * r, ey + Math.sin(a) * r * 0.8, t < 0.4 ? RAMP[5] : RAMP[3]);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 + 0.3;
    const d = t * (14 + (k % 3) * 6);
    px(ctx, ex + Math.cos(a) * d, ey + Math.sin(a) * d * 0.7 + t * t * 18, k % 2 ? RAMP[3] : RAMP[2], 2, 2);
  }
  ctx.globalAlpha = 1;
}

/** Map (across, along) in the bird's frame to the canvas: `along` points the way it flies. */
const birdPx = (ctx: CanvasRenderingContext2D, bx: number, by: number, dir: number, across: number, along: number, c: string, w = 1) =>
  px(ctx, bx + across, by + along * dir, c, w, w);

function drawFlight(ctx: CanvasRenderingContext2D, p: PhoenixData, now: number) {
  const direction = phoenixDirection(p.side);
  const dir = direction === "down" ? 1 : -1;
  const t = Math.min(1, (now - p.flightStart!) / FLIGHT_MS);
  const by = sweepFront(p.flightStart!, FLIGHT_MS, now, direction) / PHX_PX;
  // Swoops in a long S down the middle of the field.
  const bx = phoenixEggPos(p.side).x / PHX_PX + Math.sin(t * Math.PI * 2) * 40;
  const flick = Math.floor(now / 60);

  // A wall of fire across the whole width, washing along behind it and burning down as it fades.
  const BAND = 70;
  const GAP = 18; // starts behind the bird so the phoenix stays clear against the grass
  for (let d = 0; d < BAND; d++) {
    const cy = Math.round(by - dir * (d + GAP));
    if (cy < 0 || cy >= PHX_H) continue;
    const fade = 1 - d / BAND;
    for (let x = 0; x < PHX_W; x++) {
      const n = rnd(x + flick * 13, cy);
      const tongue = Math.sin(x * 0.35 + cy * 0.2 + now / 90) * 0.25;
      const heat = fade * 1.25 - 0.35 + tongue + (n - 0.5) * 0.6;
      if (heat < 0.15) continue;
      ctx.globalAlpha = Math.min(1, 0.35 + fade * 0.6);
      px(ctx, x, cy, RAMP[Math.min(4, Math.floor(heat * 4))]);
    }
  }
  ctx.globalAlpha = 1;

  // Tail: streamers of flame trailing behind it, waving.
  for (let k = 0; k < 5; k++) {
    for (let i = 0; i < 40; i++) {
      const along = -(12 + i * 1.3);
      const across = (k - 2) * (1 + i / 10) + Math.sin(i / 4 + now / 70 + k * 1.3) * (1 + i / 10);
      ctx.globalAlpha = 1 - i / 40;
      birdPx(ctx, bx, by, dir, across, along, RAMP[Math.max(1, 5 - Math.floor(i / 8))], 2);
    }
  }
  ctx.globalAlpha = 1;

  // Wings spread to both sides: fans of feathers, red at the root to gold at the
  // tips with flame flicking off; flapping sweeps them forward and back.
  const flap = Math.sin(now / 110);
  for (const side of [-1, 1]) {
    const FEATHERS = 9;
    for (let f = 0; f < FEATHERS; f++) {
      const q = f / (FEATHERS - 1); // 0 = leading edge, 1 = trailing
      const ang = 0.25 - q * 1.2 + flap * 0.35; // radians from straight out sideways, towards the tail
      const len = (24 + Math.sin(q * Math.PI) * 12 + (f === 0 ? 3 : 0)) * (0.85 + 0.15 * Math.cos(now / 110));
      for (let i = 2; i < len; i++) {
        const u = i / len;
        const shade = u < 0.35 ? 1 : u < 0.65 ? 2 : u < 0.88 ? 3 : 4;
        birdPx(ctx, bx, by, dir, side * Math.cos(ang) * i, Math.sin(ang) * i, RAMP[shade], 2);
      }
      const fl = 2 + ((Math.floor(now / 70) + f) % 3);
      for (let i = 0; i < fl; i++) birdPx(ctx, bx, by, dir, side * Math.cos(ang) * (len + i), Math.sin(ang) * (len + i) - i, RAMP[4]);
    }
  }

  // Body down the middle, tapering to the tail; gold along the spine.
  for (let along = -14; along <= 10; along++) {
    const half = along > 0 ? 5 * Math.sqrt(1 - (along / 11) ** 2) : 5 - (-along / 14) * 3;
    for (let across = -Math.ceil(half) - 1; across <= Math.ceil(half) + 1; across++) {
      const d = Math.abs(across) / Math.max(0.6, half);
      if (d > 1.25) continue;
      birdPx(ctx, bx, by, dir, across, along, d > 1 ? OUTLINE : d < 0.35 ? RAMP[4] : d < 0.7 ? RAMP[2] : RAMP[1]);
    }
  }
  // Head out front, a beak, two eyes, a crest streaming back.
  for (let a2 = -3; a2 <= 3; a2++) {
    for (let c2 = -3; c2 <= 3; c2++) {
      const d2 = a2 * a2 + c2 * c2;
      if (d2 > 12) continue;
      birdPx(ctx, bx, by, dir, c2, 14 + a2, d2 > 8 ? OUTLINE : RAMP[4]);
    }
  }
  for (let i = 0; i < 3; i++) birdPx(ctx, bx, by, dir, 0, 18 + i, i < 2 ? RAMP[3] : RAMP[2]);
  birdPx(ctx, bx, by, dir, -1, 15, "#ffffff");
  birdPx(ctx, bx, by, dir, 1, 15, "#ffffff");
  for (let k = -1; k <= 1; k++) {
    for (let i = 0; i < 9; i++) birdPx(ctx, bx, by, dir, k * (1 + i * 0.35) + Math.sin(i / 2 + now / 80 + k) * 0.8, 11 - i, RAMP[Math.max(2, 4 - Math.floor(i / 3))]);
  }
}

/** Bursting into ash on arrival, the ash falling and gathering into a new egg. */
function drawRebirth(ctx: CanvasRenderingContext2D, ex: number, ey: number, t: number, now: number) {
  drawNest(ctx, ex, ey, now);
  for (let k = 0; k < 36; k++) {
    const sx = ex + (rnd(k, 1) - 0.5) * 50;
    const sy = ey - 40 - rnd(k, 2) * 40;
    const q = Math.min(1, t * (1.2 + rnd(k, 3) * 0.6));
    const x = sx + (ex - sx) * q;
    const y = sy + (ey - 6 - sy) * q * q;
    ctx.globalAlpha = 1 - q * 0.6;
    px(ctx, x, y, k % 4 === 0 ? RAMP[2 + (k % 2)] : ASH[k % 3]);
  }
  ctx.globalAlpha = 1;
  if (t > 0.6) drawEgg(ctx, ex, ey, 0, 0, now);
}
