import type { SkillVisual } from "../../types/GameState";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { sweepFrontX } from "../../utils/gameLogic/sweepFront";

// Pixel-art Gust: a ragged, curling wall of wind sweeps from the castle to the
// forest edge, wind streaks trailing behind it and leaves and dust tumbling
// along with it. Drawn over the whole field at 2 screen px per art pixel.
// Stateless: everything comes from the time and the visual's id.
export const GUST_PX = 2;
export const GUST_W = GAME_DIMENSIONS.WIDTH / GUST_PX;
export const GUST_H = GAME_DIMENSIONS.HEIGHT / GUST_PX;

const TRAIL_MS = 400; // how long streaks drift on after the front reaches the edge
const WIND = ["#f4f4f8", "#dceaf8", "#bfe0ff", "#c8ccd8"];
const DEBRIS = ["#7cb050", "#5a8a3a", "#9ac060", "#8a6a40"];

const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0) / 4294967296;
};
const rnd = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function createGustRenderer(visual: SkillVisual) {
  const sweep = visual.duration - TRAIL_MS;
  const start = GAME_DIMENSIONS.CASTLE_WIDTH / GUST_PX;
  const speed = (GUST_W - start) / sweep; // art px per ms
  const seed = hash(visual.id);

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = now - visual.startTime;
    ctx.clearRect(0, 0, GUST_W, GUST_H);
    if (t < 0 || t > visual.duration) return;
    const front = sweepFrontX(visual.startTime, sweep, now) / GUST_PX;
    const after = Math.max(0, t - sweep); // time since the front reached the edge
    const fade = after > 0 ? 1 - after / TRAIL_MS : 1;

    // A pale wash of moving air just behind the front, in dithered bands.
    if (after === 0) {
      for (let y = 0; y < GUST_H; y++) {
        const wobble = Math.sin(y / 7 + t / 70 + seed * 6) * 3;
        for (let i = 3; i < 26; i++) {
          if ((i + y + Math.floor(t / 50)) % 3) continue;
          ctx.globalAlpha = 0.28 * (1 - i / 26);
          ctx.fillStyle = WIND[1];
          ctx.fillRect(Math.round(front + wobble - i), y, 1, 1);
        }
      }
    }

    // Streaks trailing behind the front, thinning out the further back they are.
    for (let k = 0; k < 70; k++) {
      const y = Math.floor(rnd(seed, k) * GUST_H);
      const lag = 4 + rnd(k, seed) * 150;
      const len = 6 + Math.floor(rnd(k, 2) * 22);
      const head = front - lag + after * speed;
      if (head < start) continue;
      const strength = (1 - lag / 160) * fade;
      for (let i = 0; i < len; i++) {
        const x = Math.round(head - i);
        if (x < start || x >= GUST_W) continue;
        ctx.globalAlpha = Math.max(0, strength * (1 - i / len) * 0.85);
        ctx.fillStyle = WIND[(k + (i > len / 2 ? 1 : 0)) % 2];
        ctx.fillRect(x, Math.round(y + Math.sin((x + k * 7) / 9) * 1.2), 1, 1);
      }
    }

    // The front: a wavering wall of wind, curling over at the crests.
    if (after === 0) {
      for (let y = 0; y < GUST_H; y++) {
        const wobble = Math.sin(y / 7 + t / 70 + seed * 6) * 3 + Math.sin(y / 3.1 + t / 40) * 1.2;
        const fx = Math.round(front + wobble);
        const thick = 3 + Math.floor(rnd(y, Math.floor(t / 60)) * 3);
        for (let i = 0; i < thick; i++) {
          ctx.globalAlpha = 0.95 - i * 0.14;
          ctx.fillStyle = WIND[i === 0 ? 0 : 1 + (i % 2)];
          ctx.fillRect(fx - i, y, 1, 1);
        }
      }
      // Curls: little hooks of wind rolling along the front.
      for (let k = 0; k < 9; k++) {
        const cy = Math.round(((rnd(seed, k + 50) * GUST_H + t / 25 * (k % 2 ? 1 : -1)) % GUST_H + GUST_H) % GUST_H);
        const cx = Math.round(front + Math.sin(cy / 7 + t / 70 + seed * 6) * 3);
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = WIND[0];
        for (const [dx, dy] of [[1, -2], [2, -1], [2, 0], [1, 1], [0, 1], [-1, 0]]) ctx.fillRect(cx + dx, cy + dy, 1, 1);
      }
    }

    // Leaves and dust tumbling along just behind the front.
    for (let k = 0; k < 18; k++) {
      const lag = 2 + rnd(k, seed + 3) * 40;
      const x = Math.round(front - lag + after * speed * 1.2);
      if (x < start || x >= GUST_W) continue;
      const y = Math.round(rnd(seed + 5, k) * GUST_H + Math.sin(t / 90 + k) * 4);
      const spin = Math.floor(t / 80 + k) % 2;
      ctx.globalAlpha = fade;
      ctx.fillStyle = DEBRIS[k % 4];
      ctx.fillRect(x, y, spin ? 2 : 1, spin ? 1 : 2);
    }
    ctx.globalAlpha = 1;
  };
}
