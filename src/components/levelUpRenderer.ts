import type { LevelUpAnimation } from "../types/GameState";
import type { ElementType } from "../data/elements";

// Pixel-art level-up: a column of the element's light rises from the mage while
// four-point stars orbit and climb around it. 2 screen px per art pixel, on a
// canvas centred on the mage's body.
export const LEVEL_PX = 2;
export const LEVEL_W = 40;
export const LEVEL_H = 64;
export const LEVEL_DURATION = 1500;
const CX = LEVEL_W / 2;
const FEET = LEVEL_H - 14; // art row of the mage's feet

const LIGHT: Record<ElementType, string[]> = {
  fire: ["#ffffff", "#ffe680", "#ffcc00", "#ff8a1a"],
  ice: ["#ffffff", "#bfe0ff", "#6fa8e8", "#4a6ad0"],
  earth: ["#ffffff", "#ffe680", "#b8d878", "#7cb050"],
  air: ["#ffffff", "#f4f4f8", "#c8ccd8", "#7eacc4"],
};

const STARS = 10;
const COLUMN = 30; // art px tall: about 1.5× the 40px mage

export function createLevelUpRenderer(anim: LevelUpAnimation) {
  const ramp = LIGHT[anim.elementType];
  const stars = Array.from({ length: STARS }, (_, i) => ({
    phase: (i / STARS) * Math.PI * 2,
    delay: (i / STARS) * 300,
    rise: 16 + (i % 3) * 5,
    radius: 9 + (i % 2) * 3,
  }));

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = now - anim.startTime;
    ctx.clearRect(0, 0, LEVEL_W, LEVEL_H);
    if (t < 0 || t > anim.duration) return;
    const f = t / anim.duration;

    // Light column: shoots up fast, then thins and fades.
    const grow = Math.min(1, t / 220);
    const top = FEET - COLUMN * grow;
    const width = Math.max(0, Math.round(5 * (1 - f) * (t < 220 ? 1 : 1 - (t - 220) / 1100)));
    for (let y = Math.floor(top); y <= FEET; y++) {
      const shimmer = Math.sin(y / 3 - t / 60) > 0.6;
      for (let dx = -width; dx <= width; dx++) {
        const edge = Math.abs(dx) / Math.max(1, width);
        ctx.globalAlpha = (1 - f) * (0.55 - 0.35 * edge) * (shimmer ? 1.3 : 1);
        ctx.fillStyle = edge < 0.35 ? ramp[0] : edge < 0.7 ? ramp[1] : ramp[2];
        ctx.fillRect(CX + dx, y, 1, 1);
      }
    }
    // A bright ring on the ground where the column starts.
    if (t < 400) {
      const r = 4 + (t / 400) * 10;
      ctx.globalAlpha = 1 - t / 400;
      ctx.fillStyle = ramp[2];
      for (let a = 0; a < Math.PI * 2; a += 0.5 / r) {
        ctx.fillRect(Math.round(CX + Math.cos(a) * r), Math.round(FEET + Math.sin(a) * r * 0.35), 1, 1);
      }
    }

    // Stars orbiting the column and climbing, twinkling between small and large.
    for (const s of stars) {
      const st = (t - s.delay) / 1000;
      if (st < 0 || st > 1.1) continue;
      const ang = s.phase + st * 5;
      const x = Math.round(CX + Math.cos(ang) * s.radius);
      const y = Math.round(FEET - 4 - s.rise * st + Math.sin(ang) * s.radius * 0.35);
      ctx.globalAlpha = st < 0.8 ? 1 : (1.1 - st) / 0.3;
      const big = Math.sin(st * 18 + s.phase) > 0.2;
      ctx.fillStyle = ramp[2];
      if (big) {
        ctx.fillRect(x - 2, y, 5, 1);
        ctx.fillRect(x, y - 2, 1, 5);
        ctx.fillStyle = ramp[1];
        ctx.fillRect(x - 1, y, 3, 1);
        ctx.fillRect(x, y - 1, 1, 3);
      } else {
        ctx.fillRect(x - 1, y, 3, 1);
        ctx.fillRect(x, y - 1, 1, 3);
      }
      ctx.fillStyle = ramp[0];
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalAlpha = 1;
  };
}
