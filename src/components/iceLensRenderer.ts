import type { IceLensState } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { SKILL_BASE_VALUES } from "../data/allSkills";

// The Ice Lens on one field canvas (2 screen px per art pixel): a tall, slim
// crystal lens seen edge-on, standing in front of the castle wall. It grows up
// out of the ground, a sheen runs down it and facets twinkle while it's up, and
// a star of light flares wherever a projectile splits.
export const LENS_PX = 2;
export const LENS_W = GAME_DIMENSIONS.WIDTH / LENS_PX;
export const LENS_H = GAME_DIMENSIONS.HEIGHT / LENS_PX;

const RISE_MS = 350;
const FADE_MS = 350;
const HALF_WIDTH = 5; // art px at its fattest
const OUTLINE = "#22306a";
const ICE = { white: "#ffffff", rim: "#dceaf8", light: "#bfe0ff", main: "#6fa8e8" };

const rnd = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function drawIceLens(ctx: CanvasRenderingContext2D, lens: IceLensState, now: number) {
  ctx.clearRect(0, 0, LENS_W, LENS_H);
  const cx = Math.round(SKILL_BASE_VALUES.ICE_LENS_X / LENS_PX);
  const px = (x: number, y: number, c: string, a: number) => {
    ctx.globalAlpha = a;
    ctx.fillStyle = c;
    ctx.fillRect(x, y, 1, 1);
  };

  if (now < lens.until) {
    const rise = Math.min(1, (now - lens.from) / RISE_MS);
    const grown = 1 - (1 - rise) * (1 - rise);
    const a = Math.min(1, (lens.until - now) / FADE_MS);
    const top = Math.round(LENS_H * (1 - grown));
    const sheen = ((now / 5) % (LENS_H + 80)) - 40;

    for (let y = top; y < LENS_H; y++) {
      // Edge-on biconvex profile over the part that has grown so far.
      const v = ((y - top) / Math.max(1, LENS_H - top)) * 2 - 1;
      const w = Math.max(1, Math.round(HALF_WIDTH * Math.sqrt(Math.max(0, 1 - v * v))));
      const lit = Math.max(0, 1 - Math.abs(y - sheen) / 10);

      px(cx - w - 1, y, OUTLINE, a * 0.8);
      px(cx + w + 1, y, OUTLINE, a * 0.8);
      for (let x = cx - w; x <= cx + w; x++) {
        const left = x < cx;
        px(x, y, left ? ICE.light : ICE.main, a * (0.4 + lit * 0.4));
      }
      px(cx - w, y, ICE.rim, a * 0.9);
      px(cx - w + 1, y, ICE.white, a * (0.5 + lit * 0.5));
      px(cx + w, y, ICE.light, a * 0.8);
      if (rnd(y, Math.floor(now / 140)) > 0.96) px(cx + Math.round((rnd(y, 7) - 0.5) * w), y, ICE.white, a);
    }
  }

  // A four-point star where each projectile split, shrinking as it fades.
  for (const f of lens.flashes) {
    const t = (now - f.at) / SKILL_BASE_VALUES.ICE_LENS_FLASH_MS;
    if (t < 0 || t >= 1) continue;
    const fx = Math.round(f.x / LENS_PX);
    const fy = Math.round(f.y / LENS_PX);
    const arm = Math.round(5 * (1 - t)) + 1;
    const a = 1 - t;
    px(fx, fy, ICE.white, a);
    for (let i = 1; i <= arm; i++) {
      const c = i <= arm / 2 ? ICE.white : ICE.light;
      px(fx - i, fy, c, a);
      px(fx + i, fy, c, a);
      px(fx, fy - i, c, a);
      px(fx, fy + i, c, a);
    }
    if (arm > 2) {
      px(fx - 1, fy - 1, ICE.light, a * 0.8);
      px(fx + 1, fy - 1, ICE.light, a * 0.8);
      px(fx - 1, fy + 1, ICE.light, a * 0.8);
      px(fx + 1, fy + 1, ICE.light, a * 0.8);
    }
  }
  ctx.globalAlpha = 1;
}
