import type { LandMineData } from "../types/GameState";

// Pixel-art Spore Trap: a spotted spore pod that sprouts, breathes and lets
// off the odd spore, then bursts into a spore cloud across its splash radius.
// 2 screen px per art pixel, canvas centred on the trap. Everything is derived
// from the time and the trap's id, so there's no animation state.
export const SPORE_PX = 2;
const PAD = 4;

const OUTLINE = "#1a2a10";
const POD = { light: "#b8d878", main: "#7cb050", dark: "#3e6a28" };
const SPOT = "#ffe680";
const STALK = ["#5a8a3a", "#2a4a1a"];
const CLOUD = ["#ffe680", "#b8d878", "#7cb050"];

const SPROUT_MS = 300;

export const sporeCanvasSize = (mine: LandMineData) => 2 * (Math.ceil(mine.splashRadius / SPORE_PX) + PAD);

const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0) / 4294967296;
};
const rnd = (seed: number, i: number) => {
  const x = Math.sin(seed * 9973 + i * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

export function drawSporeTrap(ctx: CanvasRenderingContext2D, mine: LandMineData, now: number, burstMs: number) {
  const size = sporeCanvasSize(mine);
  const c = size / 2;
  const ground = c + 5;
  const seed = hash(mine.id);
  ctx.clearRect(0, 0, size, size);

  if (mine.detonatedTime === undefined) {
    drawPod(ctx, c, ground, Math.min(1, (now - mine.plantedTime) / SPROUT_MS), now, seed);
    // Now and then a spore drifts up off the pod.
    for (let k = 0; k < 2; k++) {
      const p = ((now - mine.plantedTime) / 1600 + k / 2 + seed) % 1;
      if (now - mine.plantedTime < SPROUT_MS) break;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.9;
      ctx.fillStyle = k ? SPOT : POD.light;
      ctx.fillRect(Math.round(c + (rnd(seed, k) - 0.5) * 7 + Math.sin(p * 8 + k) * 1.5), Math.round(ground - 11 - p * 11), 1, 1);
    }
    ctx.globalAlpha = 1;
    return;
  }

  const t = now - mine.detonatedTime;
  const f = Math.min(1, t / burstMs);
  const reach = mine.splashRadius / SPORE_PX;

  // A dark stain on the ground where the pod was.
  ctx.globalAlpha = 0.35 * (1 - f);
  ctx.fillStyle = POD.dark;
  for (let a = 0; a < Math.PI * 2; a += 0.35) {
    for (const k of [1, 2, 3]) ctx.fillRect(Math.round(c + Math.cos(a) * k), Math.round(ground + Math.sin(a) * k * 0.4), 1, 1);
  }

  // The pod pops: a bright flash for a moment.
  if (t < 80) {
    ctx.globalAlpha = 1;
    filledCircle(ctx, c, ground - 7, 8, SPOT);
    filledCircle(ctx, c, ground - 7, 4, "#ffffff");
  }

  // Spore cloud: puffs billowing out over the splash radius, thinning as they go.
  for (let i = 0; i < 16; i++) {
    const a = rnd(seed, i) * Math.PI * 2;
    const out = reach * (0.35 + 0.6 * rnd(seed, i + 40)) * (1 - (1 - Math.min(1, t / 260)) ** 3);
    const r = (1.5 + 2.5 * rnd(seed, i + 80)) * (1 + 0.6 * f);
    ctx.globalAlpha = 0.7 * (1 - f) ** 1.3;
    filledCircle(ctx, c + Math.cos(a) * out, ground - 4 + Math.sin(a) * out * 0.55 - f * 4, r, CLOUD[i % 3]);
  }

  // Bits of pod thrown out once the flash has gone, falling back to the ground.
  ctx.globalAlpha = Math.max(0, 1 - f * 1.4);
  for (let i = 0; i < (t < 80 ? 0 : 6); i++) {
    const a = (i / 6) * Math.PI * 2 + rnd(seed, i + 9);
    const p = Math.min(1, (t - 80) / 350);
    const d = 5 + (8 + 8 * rnd(seed, i + 13)) * p;
    const z = 8 * 4 * p * (1 - p);
    const x = Math.round(c + Math.cos(a) * d);
    const y = Math.round(ground + Math.sin(a) * d * 0.5 - z);
    ctx.fillStyle = OUTLINE;
    ctx.fillRect(x - 1, y, 4, 2);
    ctx.fillRect(x, y - 1, 2, 4);
    ctx.fillStyle = i % 2 ? POD.main : POD.light;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

function filledCircle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.fillStyle = color;
  const ir = Math.ceil(r);
  for (let dy = -ir; dy <= ir; dy++) {
    const w = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)));
    if (w > 0) ctx.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2, 1);
  }
}

/** The pod on its stalk, scaled by `grow` (0..1) while sprouting, gently breathing. */
function drawPod(ctx: CanvasRenderingContext2D, c: number, ground: number, grow: number, now: number, seed: number) {
  const px: [number, number, string][] = [];
  const stalk = Math.round(3 * Math.min(1, grow * 2));
  for (let k = 0; k < stalk; k++) px.push([c, ground - k, STALK[0]], [c + 1, ground - k, STALK[1]]);
  if (grow > 0.3) px.push([c - 1, ground, STALK[0]], [c + 2, ground, STALK[0]], [c - 2, ground - 1, POD.light], [c + 3, ground - 1, POD.main]);

  const podGrow = Math.max(0, (grow - 0.3) / 0.7);
  if (podGrow > 0) {
    const breathe = 0.4 * Math.sin(now / 420 + seed * 10);
    const r = (4.2 + breathe) * podGrow;
    const pcx = c + 0.5;
    const pcy = ground - 3 - r;
    const ir = Math.ceil(r);
    for (let dy = -ir; dy <= ir; dy++) {
      for (let dx = -ir - 1; dx <= ir + 1; dx++) {
        const d = Math.hypot(dx, dy * 1.1);
        if (d > r) continue;
        const lit = dx + dy;
        const col = lit < -2 ? POD.light : lit > 2 ? POD.dark : POD.main;
        px.push([Math.round(pcx + dx), Math.round(pcy + dy), col]);
      }
    }
    if (podGrow === 1) {
      for (const [sx, sy] of [[-2, -2], [-1, -2], [2, -1], [-2, 1], [1, 1], [0, 2]]) px.push([Math.round(pcx + sx), Math.round(pcy + sy), SPOT]);
    }
  }

  const filled = new Set(px.map(([x, y]) => `${x},${y}`));
  ctx.fillStyle = OUTLINE;
  for (const [x, y] of px) {
    for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!filled.has(`${x + ex},${y + ey}`)) ctx.fillRect(x + ex, y + ey, 1, 1);
    }
  }
  for (const [x, y, col] of px) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, 1, 1);
  }
}
