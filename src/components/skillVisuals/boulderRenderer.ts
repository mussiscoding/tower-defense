import type { SkillVisual } from "../../types/GameState";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { sweepFrontX } from "../../utils/gameLogic/sweepFront";

// Pixel-art Rolling Boulder: a grey boulder rolls from the castle along its
// lane, leaving a churned brown path with tread ruts either side that fades out
// behind it, and kicking up clods and dust. Drawn over the whole field at 2
// screen px per art pixel. Stateless: everything comes from the time.
export const BOULDER_PX = 2;
export const BOULDER_W = GAME_DIMENSIONS.WIDTH / BOULDER_PX;
export const BOULDER_H = GAME_DIMENSIONS.HEIGHT / BOULDER_PX;

const FADE_MS = 1200; // how long a stretch of path lingers after the boulder passes
const OUTLINE = "#1a1010";
const ROCK = { light: "#c8ccd8", mid: "#a0a4b0", dark: "#4a4e58", pit: "#4a4e58" };
const PATH = ["#8a6a40", "#7a5a34"];
const RUT = ["#5a3a20", "#3a2010"];
const DUST = ["#b89a68", "#8a6030"];

const rnd = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function createBoulderRenderer(visual: SkillVisual) {
  const roll = visual.duration - FADE_MS;
  const start = GAME_DIMENSIONS.CASTLE_WIDTH / BOULDER_PX;
  const speed = (BOULDER_W - start) / roll; // art px per ms
  const y = Math.round(visual.centerY / BOULDER_PX);
  const r = Math.round(visual.radius / BOULDER_PX) - 1; // boulder radius
  const half = r - 1; // half the path's height

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = now - visual.startTime;
    ctx.clearRect(0, 0, BOULDER_W, BOULDER_H);
    if (t < 0 || t > visual.duration) return;
    const bx = sweepFrontX(visual.startTime, roll, now) / BOULDER_PX;
    const gone = t > roll;

    // The churned path and its ruts, each stretch fading once the boulder has passed it.
    for (let x = Math.floor(start); x < Math.min(bx, BOULDER_W); x++) {
      const age = t - (x - start) / speed;
      const a = Math.max(0, 1 - age / FADE_MS);
      if (a <= 0) continue;
      for (let dy = -half; dy <= half; dy++) {
        const edge = Math.abs(dy) >= half - 2;
        ctx.globalAlpha = a;
        if (edge) {
          // Tread ruts: regular cleats pressed into the ground.
          ctx.fillStyle = RUT[(x + (dy > 0 ? 2 : 0)) % 4 < 2 ? 1 : 0];
        } else {
          if (rnd(x, dy) < 0.08) continue;
          ctx.fillStyle = PATH[rnd(dy, x) < 0.5 ? 0 : 1];
        }
        ctx.fillRect(x, y + dy, 1, 1);
      }
    }
    ctx.globalAlpha = 1;
    if (gone) return;

    // Clods and dust kicked up behind it.
    for (let k = 0; k < 16; k++) {
      const p = ((t / 260 + k / 16) % 1);
      const x = Math.round(bx - r - p * 16 - rnd(k, 1) * 4);
      const h = Math.round(Math.sin(p * Math.PI) * (3 + rnd(k, 2) * 5));
      ctx.globalAlpha = 1 - p;
      ctx.fillStyle = DUST[k % 2];
      ctx.fillRect(x, y + Math.round((rnd(k, 3) - 0.5) * half * 1.6) - h, 2, k % 3 ? 1 : 2);
    }
    ctx.globalAlpha = 1;

    // The boulder: shaded from the upper left, outlined, with pits that turn as it rolls.
    const cx = Math.round(bx);
    const bounce = Math.floor(t / 90) % 2; // a slight judder as it rolls over the ground
    const cy = y - 1 - bounce;
    for (let dy = -r - 1; dy <= r + 1; dy++) {
      for (let dx = -r - 1; dx <= r + 1; dx++) {
        const d = Math.hypot(dx, dy);
        if (d > r + 0.9) continue;
        if (d > r - 0.2) {
          ctx.fillStyle = OUTLINE;
        } else {
          const lit = (-dx - dy) / r;
          ctx.fillStyle = lit > 0.55 ? ROCK.light : lit < -0.6 ? ROCK.dark : ROCK.mid;
        }
        ctx.fillRect(cx + dx, cy + dy, 1, 1);
      }
    }
    const turn = (bx - start) / r;
    for (let k = 0; k < 5; k++) {
      const a = turn + (k / 5) * Math.PI * 2;
      const pr = r * (k % 2 ? 0.35 : 0.62);
      const px = Math.round(cx + Math.cos(a) * pr);
      const py = Math.round(cy + Math.sin(a) * pr);
      ctx.fillStyle = ROCK.pit;
      ctx.fillRect(px, py, 2, 1);
      ctx.fillStyle = ROCK.light;
      ctx.fillRect(px, py - 1, 1, 1);
    }
  };
}
