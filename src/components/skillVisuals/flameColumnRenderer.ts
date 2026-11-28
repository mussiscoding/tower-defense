import type { SkillVisual } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../../data/allSkills";

// Pixel-art Flame Column: a scorch circle glows on the ground and spits sparks,
// then a pillar of fire erupts from it (white-hot at the base, red tongues at
// the top) with a shockwave and embers at its foot, before it thins, dims and
// breaks up into rising embers. 2 screen px per art pixel; the canvas sits on
// the column's ground point. Stateless: everything comes from the time and id.
export const COLUMN_PX = 2;
const ERUPT_MS = SKILL_BASE_VALUES.FIRE_FLAME_COLUMN_ERUPT_MS;

const HEIGHT = 75; // art px the pillar reaches at its tallest
const PAD = 8;

const RAMP = ["#5a120c", "#d83a1a", "#ff8a1a", "#ffcc00", "#ffe680", "#ffffff"];
const SCORCH = "#3a2010";

export const columnCanvasSize = (visual: SkillVisual) => ({
  w: 2 * (Math.ceil(visual.radius / COLUMN_PX) + PAD),
  above: HEIGHT + PAD, // art px above the ground point
  below: Math.ceil(visual.radius / COLUMN_PX / 2) + PAD,
});

const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0) / 4294967296;
};
const rnd = (a: number, b: number, c = 0) => {
  const x = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return x - Math.floor(x);
};

export function createFlameColumnRenderer(visual: SkillVisual) {
  const { w, above, below } = columnCanvasSize(visual);
  const cx = w / 2;
  const gy = above; // ground line
  const r = visual.radius / COLUMN_PX;
  const seed = hash(visual.id);

  const dot = (ctx: CanvasRenderingContext2D, x: number, y: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  };

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = now - visual.startTime;
    ctx.clearRect(0, 0, w, above + below);
    if (t < 0 || t > visual.duration) return;
    const flick = Math.floor(t / 50);

    // The ground: a scorch circle that glows as it winds up, then burns out to a mark.
    const glow = t < ERUPT_MS ? t / ERUPT_MS : Math.max(0, 1 - (t - ERUPT_MS) / 400);
    const fadeOut = Math.min(1, (visual.duration - t) / 250);
    for (let dy = -Math.ceil(r / 2); dy <= Math.ceil(r / 2); dy++) {
      for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
        const d = Math.hypot(dx / r, dy / (r / 2));
        if (d > 1) continue;
        const heat = glow * (1.1 - d) * 1.4 + (rnd(dx + seed, dy, flick) - 0.5) * 0.3;
        ctx.globalAlpha = fadeOut;
        if (heat > 0.25) dot(ctx, cx + dx, gy + dy, RAMP[Math.min(4, Math.floor(heat * 4))]);
        else if (d > 0.75 || rnd(dx, dy) < 0.4) dot(ctx, cx + dx, gy + dy, SCORCH);
      }
    }
    ctx.globalAlpha = 1;

    // Sparks spitting up off the circle as it winds up.
    if (t < ERUPT_MS) {
      const p = t / ERUPT_MS;
      for (let k = 0; k < 8; k++) {
        const q = (t / 220 + rnd(k, seed)) % 1;
        const x = cx + (rnd(seed, k) - 0.5) * r * 1.6;
        ctx.globalAlpha = (1 - q) * p;
        dot(ctx, x, gy - q * 18 * p, RAMP[3 + (k % 2)]);
      }
      ctx.globalAlpha = 1;
      return;
    }

    // The pillar: shoots up in a few frames, then thins and dims as it burns out.
    const e = t - ERUPT_MS;
    const rise = Math.min(1, e / 70);
    const burn = Math.max(0, (e - 120) / (visual.duration - ERUPT_MS - 120)); // 0 -> 1 burning out
    const height = HEIGHT * rise * (1 - burn * 0.35);
    const baseW = r * 0.9 * (1 - burn * 0.6);
    const bottom = burn * height * 0.5; // the base lifts off the ground as it dies
    for (let y = Math.floor(bottom); y < height; y++) {
      const u = y / Math.max(1, height); // 0 at the ground, 1 at the top
      const half = baseW * (1 - u * 0.45) + Math.sin(y / 5 + t / 45 + seed * 6) * 0.8;
      const sway = Math.sin(y / 9 + t / 70) * u * 2.2;
      for (let dx = -Math.ceil(half) - 2; dx <= Math.ceil(half) + 2; dx++) {
        const across = Math.abs(dx - sway) / Math.max(1, half);
        // Hot in the middle and at the base, cooler and ragged towards the edges and the top.
        const heat = (1.25 - across) * (1.15 - u * 0.75) * (1 - burn * 0.55) + (rnd(dx + flick * 7, y, seed) - 0.5) * 0.5;
        if (heat < 0.15) continue;
        // Tongues: the top edge breaks into flickering points.
        if (u > 0.8 && rnd(dx, flick, y) > (1 - u) * 5) continue;
        dot(ctx, cx + dx, gy - y, RAMP[Math.max(0, Math.min(5, Math.floor(heat * 4.4)))]);
      }
    }

    // A shockwave ring and embers bursting out at the foot as it erupts.
    if (e < 220) {
      const q = e / 220;
      const ring = r * (0.6 + q * 0.9);
      ctx.globalAlpha = 1 - q;
      for (let a = 0; a < Math.PI * 2; a += 0.1) dot(ctx, cx + Math.cos(a) * ring, gy + Math.sin(a) * ring * 0.45, q < 0.4 ? RAMP[5] : RAMP[3]);
      ctx.globalAlpha = 1;
    }
    for (let k = 0; k < 12; k++) {
      const q = Math.min(1, e / (350 + rnd(k, seed) * 300));
      const a = -Math.PI / 2 + (rnd(seed, k) - 0.5) * 2.4;
      const d = q * (14 + rnd(k, 3) * 22);
      ctx.globalAlpha = 1 - q;
      dot(ctx, cx + Math.cos(a) * d, gy - 4 + Math.sin(a) * d + q * q * 14, k % 3 ? RAMP[3] : RAMP[4]);
    }

    // Embers rising off the top as it burns out.
    if (burn > 0) {
      for (let k = 0; k < 10; k++) {
        const q = (burn * 1.3 + rnd(k, seed + 1) * 0.5) % 1;
        ctx.globalAlpha = (1 - q) * (1 - burn * 0.5);
        dot(ctx, cx + (rnd(seed + 2, k) - 0.5) * baseW * 2 + Math.sin(q * 6 + k) * 2, gy - height * 0.7 - q * 24, k % 2 ? RAMP[3] : RAMP[2]);
      }
    }
    ctx.globalAlpha = 1;
  };
}
