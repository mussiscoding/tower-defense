import type { SkillVisual } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../../data/allSkills";

// Pixel-art Updraft: a ring of wind spins up on the ground and a spiralling
// column of air grows out of it, lifting leaves and dust, spins while the
// enemies hang in it, collapses as they drop, and a ring of dust and slam lines
// bursts out as they hit the ground. 2 screen px per art pixel; the canvas
// stands on the whirl's centre.
export const UPDRAFT_PX = 2;
const COLUMN = 48; // art px the column reaches
const PAD = 10;

const WIND = ["#f4f4f8", "#dceaf8", "#bfe0ff", "#c8ccd8"];
const DUST = ["#b89a68", "#8a6a40"];
const LEAF = ["#7cb050", "#5a8a3a"];

export const updraftCanvasSize = (visual: SkillVisual) => {
  const r = Math.ceil(visual.radius / UPDRAFT_PX);
  return { w: 2 * (Math.ceil(r * 1.4) + PAD), above: COLUMN + PAD, below: Math.ceil(r * 0.6) + PAD };
};

const rnd = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function createUpdraftRenderer(visual: SkillVisual) {
  const { w, above, below } = updraftCanvasSize(visual);
  const cx = w / 2;
  const gy = above;
  const r = visual.radius / UPDRAFT_PX;
  const { AIR_UPDRAFT_RISE_MS: RISE, AIR_UPDRAFT_HANG_MS: HANG, AIR_UPDRAFT_DROP_MS: DROP } = SKILL_BASE_VALUES;
  const LAND = RISE + HANG + DROP;

  const dot = (ctx: CanvasRenderingContext2D, x: number, y: number, c: string, s = 1) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), s, s);
  };

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = now - visual.startTime;
    ctx.clearRect(0, 0, w, above + below);
    if (t < 0 || t > visual.duration) return;

    // How tall the column stands: grows on the rise, holds, collapses on the drop.
    const height = t < RISE ? COLUMN * (t / RISE) : t < RISE + HANG ? COLUMN : t < LAND ? COLUMN * (1 - (t - RISE - HANG) / DROP) : 0;
    const spin = now / 140;

    if (t < LAND) {
      // A ring of wind dashes spinning on the ground.
      ctx.globalAlpha = Math.min(1, t / 150);
      for (let k = 0; k < 28; k++) {
        const a = spin * 1.4 + (k / 28) * Math.PI * 2;
        if (k % 4 === 3) continue;
        dot(ctx, cx + Math.cos(a) * r, gy + Math.sin(a) * r * 0.4, WIND[k % 2 ? 1 : 3]);
      }

      // The column: streams of air spiralling up, wider towards the top; the
      // halves behind the column drawn fainter.
      for (let k = 0; k < 10; k++) {
        for (let h = 0; h < height; h++) {
          const rr = r * (0.45 + 0.4 * (h / COLUMN));
          const a = spin + (k / 10) * Math.PI * 2 + h * 0.12;
          const front = Math.sin(a) > 0;
          ctx.globalAlpha = front ? 0.9 : 0.35;
          dot(ctx, cx + Math.cos(a) * rr, gy - h + Math.sin(a) * rr * 0.35, WIND[front ? k % 2 : 2], front && k % 2 === 0 ? 2 : 1);
        }
      }

      // Leaves and dust carried up and round.
      for (let k = 0; k < 14; k++) {
        const q = (now / 900 + rnd(k, 1)) % 1;
        const h = q * height;
        const rr = r * (0.4 + 0.45 * q);
        const a = spin * 1.2 + rnd(k, 2) * Math.PI * 2 + q * 4;
        ctx.globalAlpha = 1 - q * 0.6;
        dot(ctx, cx + Math.cos(a) * rr, gy - h + Math.sin(a) * rr * 0.35, k % 3 ? DUST[k % 2] : LEAF[k % 2], k % 4 === 0 ? 2 : 1);
      }
      ctx.globalAlpha = 1;
      return;
    }

    // The slam: a ring of dust and slam lines bursting out from where they landed.
    const q = Math.min(1, (t - LAND) / (visual.duration - LAND));
    const ring = r * (0.5 + q * 0.9);
    ctx.globalAlpha = 1 - q;
    for (let a = 0; a < Math.PI * 2; a += 0.07) {
      const jitter = rnd(Math.floor(a * 40), 3) * 2;
      dot(ctx, cx + Math.cos(a) * (ring + jitter), gy + Math.sin(a) * (ring + jitter) * 0.4, DUST[Math.floor(a * 10) % 2], 2);
    }
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      for (let i = 0; i < 4; i++) dot(ctx, cx + Math.cos(a) * (ring * 0.5 + i * 2), gy + Math.sin(a) * (ring * 0.5 + i * 2) * 0.4, WIND[0]);
    }
    ctx.globalAlpha = 1;
  };
}
