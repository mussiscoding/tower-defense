import type { SkillVisual } from "../../types/GameState";
import { GAME_DIMENSIONS, MAGE_Y } from "../../constants/gameDimensions";
import { drawChunk } from "./rubbleRenderer";
import { MAGE_STAFF_HEAD } from "../../constants/mageLayout";

// Pixel-art Rockfall: a boulder lobbed from the earth mage lands at the halfway
// point (when the damage applies), throwing up dust, cracks and debris. Drawn
// over the whole field at 2 screen px per art pixel.
export const ROCK_PX = 2;
export const ROCK_W = GAME_DIMENSIONS.WIDTH / ROCK_PX;
export const ROCK_H = GAME_DIMENSIONS.HEIGHT / ROCK_PX;

const OUTLINE = "#1a1010";
const STONE = ["#c8ccd8", "#a0a4b0", "#4a4e58"];
const DIRT = ["#8a6030", "#6a4020", "#3a2010"];
const MARK = "#c98f1a";

// Launched from the earth mage's staff.
const LAUNCH_X = (GAME_DIMENSIONS.DEFENDER_SPAWN_X + MAGE_STAFF_HEAD.x) / ROCK_PX;
const LAUNCH_Y = (MAGE_Y.earth + MAGE_STAFF_HEAD.y) / ROCK_PX;

// A lumpy 13x13 boulder with a few pits, built once.
const B = 13;
const BOULDER: boolean[][] = Array.from({ length: B }, (_, j) =>
  Array.from({ length: B }, (_, i) => {
    const a = Math.atan2(j - 6, i - 6);
    return Math.hypot(i - 6, j - 6) < 5.6 + 0.8 * Math.sin(a * 3) + 0.4 * Math.cos(a * 5);
  }),
);
const SPOTS: [number, number][] = [[3, 4], [4, 4], [7, 7], [8, 3], [5, 9], [9, 8]];

interface Bit {
  colors?: string[]; // a rock chunk (drawn like Rubble's) rather than a single grit pixel
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  life: number;
  bounced: boolean;
}

const px = (ctx: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = 1) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

const filledEllipse = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) => {
  ctx.fillStyle = color;
  for (let dy = -Math.ceil(r / 2); dy <= Math.ceil(r / 2); dy++) {
    const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (2 * dy / r) ** 2)));
    ctx.fillRect(Math.round(cx - w), Math.round(cy + dy), w * 2 + 1, 1);
  }
};

const ellipse = (ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string, step = 0.8) => {
  for (let a = 0; a < Math.PI * 2; a += step / Math.max(1, r)) {
    px(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.5, color);
  }
};

export function createRockfallRenderer(visual: SkillVisual) {
  const tx = visual.centerX / ROCK_PX;
  const ty = visual.centerY / ROCK_PX;
  const reach = visual.radius / ROCK_PX;
  const half = visual.duration / 2;
  const dist = Math.hypot(tx - LAUNCH_X, ty - LAUNCH_Y);
  const apex = 30 + dist * 0.25;
  const cracks = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + Math.random() * 0.6;
    const pts: [number, number][] = [];
    let x = 0;
    let y = 0;
    const len = reach * (0.45 + Math.random() * 0.35);
    for (let s = 0; s < len; s++) {
      x += Math.cos(a) + (Math.random() - 0.5) * 0.9;
      y += (Math.sin(a) + (Math.random() - 0.5) * 0.9) * 0.5;
      pts.push([x, y]);
    }
    return pts;
  });
  const bits: Bit[] = [];
  const dust: { a: number; r: number; size: number; color: string }[] = [];
  let last = 0;
  let landed = false;

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = now - visual.startTime;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    ctx.clearRect(0, 0, ROCK_W, ROCK_H);
    if (t < 0 || t > visual.duration) return;

    if (t < half) {
      const p = t / half;
      // Target marker: a dotted ring tightening onto the landing spot.
      ctx.globalAlpha = 0.5 + 0.5 * p;
      ellipse(ctx, tx, ty, reach * (1.3 - 0.5 * p), MARK, 2.2);
      ctx.globalAlpha = 1;

      // Shadow under the boulder's ground position, growing and darkening as it drops.
      const gx = LAUNCH_X + (tx - LAUNCH_X) * p;
      const gy = LAUNCH_Y + (ty - LAUNCH_Y) * p;
      const z = apex * 4 * p * (1 - p) + (1 - p) * 4;
      ctx.globalAlpha = 0.12 + 0.3 * p;
      filledEllipse(ctx, gx, gy + 6, 3 + 4 * p, "#000000");
      ctx.globalAlpha = 1;

      // The boulder, tumbling a quarter turn every 70ms, light staying top-left.
      const q = Math.floor(t / 70) % 4;
      const n = B - 1;
      const rot = (i: number, j: number): [number, number] =>
        q === 0 ? [i, j] : q === 1 ? [n - j, i] : q === 2 ? [n - i, n - j] : [j, n - i];
      const spots = new Set(SPOTS.map(([i, j]) => rot(i, j).join(",")));
      const bx = Math.round(gx - 6);
      const by = Math.round(gy - z - 6);
      const cells: [number, number, string][] = [];
      BOULDER.forEach((row, j) =>
        row.forEach((solid, i) => {
          if (!solid) return;
          const lit = i + j;
          const col = spots.has(`${i},${j}`) ? STONE[2] : lit < 9 ? STONE[0] : lit < 16 ? STONE[1] : STONE[2];
          cells.push([bx + i, by + j, col]);
        }),
      );
      const filled = new Set(cells.map(([x, y]) => `${x},${y}`));
      for (const [x, y] of cells) {
        for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (!filled.has(`${x + ex},${y + ey}`)) px(ctx, x + ex, y + ey, OUTLINE);
        }
      }
      for (const [x, y, col] of cells) px(ctx, x, y, col);
      return;
    }

    const after = t - half;
    const f = after / half;

    if (!landed) {
      landed = true;
      // Chunks start spread round the crater's rim and fly well out, so they don't clump.
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
        const sp = 35 + Math.random() * 35;
        bits.push({
          x: tx + Math.cos(a) * 5, y: ty + Math.sin(a) * 2.5, z: 3, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.5, vz: 30 + Math.random() * 45,
          size: i % 3 === 0 ? 3 : 2, color: "", colors: i % 2 ? STONE : DIRT, life: 0.65 + Math.random() * 0.3, bounced: false,
        });
      }
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + Math.random() * 0.4;
        dust.push({ a, r: 2, size: 3 + Math.random() * 2.5, color: i % 3 ? DIRT[0] : DIRT[1] });
      }
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        bits.push({
          x: tx + Math.cos(a) * reach * 0.4, y: ty + Math.sin(a) * reach * 0.2, z: 0, vx: Math.cos(a) * 6, vy: 0, vz: 8 + Math.random() * 8,
          size: 1, color: DIRT[0], life: 0.5, bounced: true,
        });
      }
    }

    // Crater and cracks, fading in the second half of the aftermath.
    const fade = f < 0.5 ? 1 : 1 - (f - 0.5) / 0.5;
    ctx.globalAlpha = fade;
    for (const pts of cracks) for (const [x, y] of pts) px(ctx, tx + x, ty + y, DIRT[2]);
    filledEllipse(ctx, tx, ty, 9, DIRT[0]);
    filledEllipse(ctx, tx, ty, 7, DIRT[2]);
    ctx.globalAlpha = 1;

    // Impact flash, then a dust shockwave across the splash radius.
    if (after < 70) {
      filledEllipse(ctx, tx, ty, 10, "#ffe680");
      filledEllipse(ctx, tx, ty, 6, "#ffffff");
    }
    const ring = reach * Math.min(1, after / 260);
    ctx.globalAlpha = Math.max(0, 1 - after / 320);
    ellipse(ctx, tx, ty, ring, DIRT[0], 0.7);
    ellipse(ctx, tx, ty, ring - 1, MARK, 1.2);
    ctx.globalAlpha = 1;

    // Dust clouds billowing out and up, thinning as they go.
    for (const d of dust) {
      const out = reach * 0.75 * Math.sqrt(f);
      ctx.globalAlpha = 0.75 * (1 - f);
      filledEllipse(ctx, tx + Math.cos(d.a) * out, ty + Math.sin(d.a) * out * 0.5 - f * 6, d.size * (1 + f), d.color);
    }
    ctx.globalAlpha = 1;

    // Debris thrown out, bouncing once.
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.life -= dt;
      if (b.life <= 0) {
        bits.splice(i, 1);
        continue;
      }
      b.vz -= 160 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      if (b.z < 0) {
        b.z = 0;
        if (!b.bounced) {
          b.bounced = true;
          b.vz = -b.vz * 0.35;
          b.vx *= 0.5;
          b.vy *= 0.5;
        } else {
          b.vz = 0;
          b.vx *= 0.8;
          b.vy *= 0.8;
        }
      }
      ctx.globalAlpha = Math.min(1, b.life / 0.2);
      if (b.colors) drawChunk(ctx, Math.round(b.x), Math.round(b.y - b.z), b.size, b.colors);
      else px(ctx, b.x, b.y - b.z, b.color, b.size, b.size);
    }
    ctx.globalAlpha = 1;
  };
}
