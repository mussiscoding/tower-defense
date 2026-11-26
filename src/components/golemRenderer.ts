import type { GolemData } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { GOLEM_CRUMBLE_MS, GOLEM_RISE_MS } from "../utils/gameLogic/golem";

// Draws Golems on one field-sized canvas (1:1 with the screen): the recoloured
// werebear walk cycle at a crisp 3x, climbing out of the ground in a cloud of
// dust, lunging into punches with an impact flash and flying chips, and
// sinking into a burst of rubble when it crumbles. Effects use 2px art pixels.
export const GOLEM_W = GAME_DIMENSIONS.WIDTH;
export const GOLEM_H = GAME_DIMENSIONS.HEIGHT;

const SRC = { x: 42, y: 39, w: 21, h: 19 }; // the creature within each 100px frame
const SCALE = 3;
const FRAMES = 8;
const W = SRC.w * SCALE;
const H = SRC.h * SCALE;
const PUNCH_MS = 260;
const OUTLINE = "#1a1010";
const ROCK = ["#c8ccd8", "#a0a4b0", "#747886", "#4a4e58"];
const DUST = ["#b89a68", "#8a6a40"];
const GLOW = "#b8ff60";

const rnd = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0) / 4294967296;
};
/** One 2x2 "art pixel". */
const dot = (ctx: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, w * 2, h * 2);
};
const chunk = (ctx: CanvasRenderingContext2D, x: number, y: number, s: number, c: string) => {
  dot(ctx, x - 2, y, OUTLINE, s + 2, s);
  dot(ctx, x, y - 2, OUTLINE, s, s + 2);
  dot(ctx, x, y, c, s, s);
};

export function drawGolems(ctx: CanvasRenderingContext2D, golems: GolemData[], sheet: HTMLImageElement, now: number) {
  ctx.clearRect(0, 0, GOLEM_W, GOLEM_H);
  ctx.imageSmoothingEnabled = false;
  for (const g of golems) {
    const seed = hash(g.id);
    const age = now - g.startTime;
    const crumble = g.crumbleAt !== undefined ? (now - g.crumbleAt) / GOLEM_CRUMBLE_MS : 0;

    // Shadow on the ground.
    ctx.globalAlpha = 0.25 * (1 - crumble);
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.ellipse(g.x, g.y, 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Punch lunge: a quick step into the hit and back.
    const sincePunch = now - g.lastPunch;
    const lunge = sincePunch < PUNCH_MS ? (sincePunch < 90 ? sincePunch / 90 : 1 - (sincePunch - 90) / (PUNCH_MS - 90)) * 10 * g.facing : 0;

    if (crumble < 0.5) {
      const rise = Math.min(1, age / GOLEM_RISE_MS);
      const frame = g.moving ? Math.floor(now / 110) % FRAMES : 0;
      const shown = Math.ceil(SRC.h * rise); // rows visible as it climbs out
      const sink = crumble * 2 * H * 0.6; // sinks as it crumbles
      ctx.save();
      ctx.globalAlpha = 1 - crumble * 2;
      ctx.beginPath();
      ctx.rect(0, 0, GOLEM_W, g.y + 2); // nothing below the ground line
      ctx.clip();
      ctx.translate(Math.round(g.x + lunge), 0);
      ctx.scale(g.facing, 1);
      ctx.drawImage(
        sheet,
        frame * 100 + SRC.x, SRC.y, SRC.w, shown,
        -Math.round(W / 2), Math.round(g.y - shown * SCALE + sink), W, shown * SCALE,
      );
      ctx.restore();
    }

    // Dust kicked up as it climbs out of the ground.
    if (age < GOLEM_RISE_MS + 250) {
      const p = age / (GOLEM_RISE_MS + 250);
      for (let k = 0; k < 16; k++) {
        const a = Math.PI * (1 + rnd(k, seed));
        const d = 10 + p * (16 + rnd(k, 1) * 18);
        ctx.globalAlpha = 1 - p;
        dot(ctx, g.x + Math.cos(a) * d * 1.4, g.y + Math.sin(a) * d * 0.4, DUST[k % 2], k % 3 ? 1 : 2, 1);
      }
      ctx.globalAlpha = 1;
    }

    // Punch impact at the target: a big flash, a ring of dust, rock chips flying off.
    if (sincePunch < 320 && g.punchTargetX !== undefined && g.punchTargetY !== undefined) {
      const p = sincePunch / 320;
      const tx = g.punchTargetX;
      const ty = g.punchTargetY;
      if (sincePunch < 110) {
        // A four-point star, longest at the moment of impact.
        const q = sincePunch / 110;
        const arm = Math.round(10 * (1 - q * 0.6));
        for (let i = -arm; i <= arm; i++) {
          const c = Math.abs(i) < arm * 0.4 ? "#ffffff" : "#e8ffd0";
          dot(ctx, tx + i * 2, ty, c);
          dot(ctx, tx, ty + i * 2, c);
          if (Math.abs(i) < arm * 0.5) {
            dot(ctx, tx + i * 2, ty + i * 2, "#ffffff");
            dot(ctx, tx + i * 2, ty - i * 2, "#ffffff");
          }
        }
        dot(ctx, tx - 2, ty - 2, GLOW, 3, 3);
        dot(ctx, tx, ty, "#ffffff");
      }
      // Dust ring spreading along the ground.
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2;
        const d = 8 + p * 30;
        ctx.globalAlpha = (1 - p) * 0.9;
        dot(ctx, tx + Math.cos(a) * d * 1.3, ty + 8 + Math.sin(a) * d * 0.35, DUST[k % 2]);
      }
      // Chips thrown up and away from the fist.
      for (let k = 0; k < 9; k++) {
        const a = -Math.PI / 2 + (rnd(k, g.lastPunch) - 0.5) * 2.4;
        const d = 6 + p * (20 + rnd(g.lastPunch, k) * 20);
        ctx.globalAlpha = 1 - p * p;
        chunk(ctx, tx + Math.cos(a) * d * g.facing + p * 10 * g.facing, ty + Math.sin(a) * d + p * p * 40, k % 3 ? 1 : 2, ROCK[k % 4]);
      }
      ctx.globalAlpha = 1;
    }

    // Crumbling: rubble bursting out and falling, the crystal core's glow going out.
    if (crumble > 0) {
      for (let k = 0; k < 22; k++) {
        const vx = (rnd(k, seed) - 0.5) * 70;
        const up = 20 + rnd(seed, k) * 30;
        const x = g.x + (rnd(k, 3) - 0.5) * W * 0.7 + vx * crumble;
        const y = Math.min(g.y - 2, g.y - H * (0.2 + rnd(k, 4) * 0.6) - up * crumble + 120 * crumble * crumble);
        ctx.globalAlpha = Math.min(1, (1 - crumble) * 2.5);
        chunk(ctx, x, y, k % 4 === 0 ? 3 : 2, ROCK[k % 4]);
      }
      if (crumble < 0.4) {
        ctx.globalAlpha = 1 - crumble / 0.4;
        dot(ctx, g.x - 2, g.y - H * 0.45, GLOW, 2, 2);
      }
      ctx.globalAlpha = 1;
    }
  }
}
