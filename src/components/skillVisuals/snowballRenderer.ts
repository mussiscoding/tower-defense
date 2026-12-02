import type { SkillVisual } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../../data/allSkills";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { sweepFront, sweepLaneAt } from "../../utils/gameLogic/sweepFront";

// Pixel-art Snowball: thrown from the ice mage, it grows as it rolls to the
// forest edge, leaving a short streak of packed snow just behind it and
// flinging up powder. Drawn over the whole field at 2 screen px per art
// pixel. Stateless: everything comes from the time.
export const SNOW_PX = 2;
export const SNOW_W = GAME_DIMENSIONS.WIDTH / SNOW_PX;
export const SNOW_H = GAME_DIMENSIONS.HEIGHT / SNOW_PX;

const TRAIL_MS = SKILL_BASE_VALUES.ICE_SNOWBALL_TRAIL_MS;
const OUTLINE = "#22306a";
const SNOW = { light: "#ffffff", mid: "#f4f4f8", shade: "#dceaf8", deep: "#bfe0ff", rim: "#6fa8e8" };

const rnd = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function createSnowballRenderer(visual: SkillVisual) {
  const roll = visual.duration - TRAIL_MS;
  const lane = visual.lane ?? { y: visual.centerY, radius: visual.radius };
  const start = GAME_DIMENSIONS.CASTLE_WIDTH / SNOW_PX;
  const span = (GAME_DIMENSIONS.WIDTH - GAME_DIMENSIONS.CASTLE_WIDTH) / SNOW_PX;

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = now - visual.startTime;
    ctx.clearRect(0, 0, SNOW_W, SNOW_H);
    if (t < 0 || t > visual.duration) return;
    const p = Math.min(1, t / roll);
    const bx = sweepFront(visual.startTime, roll, now) / SNOW_PX;
    const ball = sweepLaneAt(lane, p);
    const by = ball.y / SNOW_PX;
    const r = Math.max(3, ball.radius / SNOW_PX);

    // The track: packed snow as wide as the ball was there, melting once it's passed.
    for (let x = Math.floor(start); x < Math.min(bx, SNOW_W); x++) {
      const px = (x - start) / span;
      const age = t - px * roll;
      const a = Math.max(0, 1 - age / TRAIL_MS);
      if (a <= 0) continue;
      const here = sweepLaneAt(lane, px);
      const cy = here.y / SNOW_PX;
      const half = (here.radius / SNOW_PX) * 0.5;
      for (let dy = Math.floor(-half); dy <= half; dy++) {
        const edge = Math.abs(dy) > half - 1.5;
        if (!edge && rnd(x, dy) < 0.03) continue;
        ctx.globalAlpha = a * 0.95;
        ctx.fillStyle = edge ? SNOW.deep : rnd(dy, x) < 0.5 ? SNOW.mid : SNOW.shade;
        ctx.fillRect(x, Math.round(cy + dy), 1, 1);
      }
    }
    ctx.globalAlpha = 1;
    if (t > roll) {
      // It bursts at the edge: clumps of snow flung out from where it stopped.
      const q = (t - roll) / TRAIL_MS;
      const end = sweepLaneAt(lane, 1);
      const ex = (GAME_DIMENSIONS.WIDTH - 20 - end.radius) / SNOW_PX;
      const er = end.radius / SNOW_PX;
      for (let k = 0; k < 40; k++) {
        const ang = rnd(k, 2) * Math.PI * 2;
        const d = er * (0.3 + rnd(k, 5) * 0.9) * (0.4 + q * 0.8);
        const s = rnd(k, 9) < 0.4 ? 3 : 2;
        ctx.globalAlpha = 1 - q * q;
        ctx.fillStyle = k % 4 ? SNOW.mid : SNOW.deep;
        ctx.fillRect(Math.round(ex + Math.cos(ang) * d), Math.round(end.y / SNOW_PX + Math.sin(ang) * d + q * q * 8), s, s);
      }
      ctx.globalAlpha = 1;
      return;
    }

    // Powder flung up off the top and back of the ball.
    for (let k = 0; k < 14; k++) {
      const q = (t / 300 + k / 14) % 1;
      const ang = Math.PI * (0.55 + rnd(k, 1) * 0.6); // up and backwards
      const d = r * (0.9 + q * 0.9);
      ctx.globalAlpha = 1 - q;
      ctx.fillStyle = k % 3 ? SNOW.mid : SNOW.light;
      ctx.fillRect(Math.round(bx + Math.cos(ang) * d), Math.round(by - Math.sin(ang) * d * 0.8 + q * 4), 1, 1);
    }
    ctx.globalAlpha = 1;

    // The ball: outlined, lit from the upper left, with clumps that turn as it rolls.
    const ir = Math.ceil(r) + 1;
    for (let dy = -ir; dy <= ir; dy++) {
      for (let dx = -ir; dx <= ir; dx++) {
        const d = Math.hypot(dx, dy);
        if (d > r + 0.9) continue;
        if (d > r - 0.2) {
          ctx.fillStyle = OUTLINE;
        } else {
          // Distance from a highlight up and to the left gives it a round, lit look.
          const l = Math.hypot(dx + r * 0.35, dy + r * 0.35) / r;
          ctx.fillStyle = l < 0.35 ? SNOW.light : l < 0.8 ? SNOW.mid : l < 1.1 ? SNOW.shade : l < 1.3 ? SNOW.deep : SNOW.rim;
        }
        ctx.fillRect(Math.round(bx + dx), Math.round(by + dy), 1, 1);
      }
    }
    const turn = (bx - start) / r;
    const clumps = 4 + Math.floor(r / 6);
    for (let k = 0; k < clumps; k++) {
      const a = turn + (k / clumps) * Math.PI * 2 + rnd(k, 7);
      const cr = r * (0.3 + rnd(k, 3) * 0.45);
      const cx = Math.round(bx + Math.cos(a) * cr);
      const cy = Math.round(by + Math.sin(a) * cr);
      const s = r > 12 ? 2 : 1;
      ctx.fillStyle = SNOW.deep;
      ctx.fillRect(cx, cy + 1, s, 1);
      ctx.fillStyle = SNOW.light;
      ctx.fillRect(cx, cy, s, 1);
    }
  };
}
