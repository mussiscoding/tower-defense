import type { SkillVisual } from "../../types/GameState";

// Pixel-art Wind Blade: a white crescent slash sweeps across the executed enemy,
// leaves a pale afterimage and fades, flinging off a few flecks of wind. 2
// screen px per art pixel, canvas centred on the enemy.
export const BLADE_PX = 2;
const PAD = 6;
const SWEEP_MS = 110; // the cut itself
const CORE = "#ffffff";
const EDGE = ["#f4f4f8", "#dceaf8", "#bfe0ff"];

export const bladeCanvasSize = (visual: SkillVisual) => 2 * (Math.ceil(visual.radius / BLADE_PX) + PAD);

export function createWindBladeRenderer(visual: SkillVisual) {
  const size = bladeCanvasSize(visual);
  const c = size / 2;
  const r = visual.radius / BLADE_PX;
  // A crescent arc, tilted so the cut runs from upper left to lower right.
  const A0 = Math.PI * 1.05;
  const A1 = Math.PI * 1.95;
  const TILT = 0.6;
  const at = (a: number, rr: number): [number, number] => {
    const lx = Math.cos(a) * rr;
    const ly = Math.sin(a) * rr * 0.55 + r * 0.25;
    return [Math.round(c + lx * Math.cos(TILT) - ly * Math.sin(TILT)), Math.round(c + lx * Math.sin(TILT) + ly * Math.cos(TILT))];
  };

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = now - visual.startTime;
    ctx.clearRect(0, 0, size, size);
    if (t < 0 || t > visual.duration) return;
    const reach = Math.min(1, t / SWEEP_MS); // how far along the arc the cut has got
    const fade = t < SWEEP_MS ? 1 : 1 - (t - SWEEP_MS) / (visual.duration - SWEEP_MS);

    // Afterimage first (wider, paler), then the blade on top.
    for (const [spread, colors, alpha] of [[1.8, [EDGE[2]], 0.45], [1, EDGE, 1]] as const) {
      const steps = 60;
      for (let i = 0; i <= steps * reach; i++) {
        const f = i / steps;
        const a = A0 + (A1 - A0) * f;
        // Thickest in the middle of the arc, tapering to points at the ends.
        const thick = Math.sin(f * Math.PI) ** 1.5 * 1.8 * spread;
        for (let k = -thick; k <= thick; k += 0.5) {
          const rr = r * 0.8 + k;
          const [x, y] = at(a, rr);
          const inner = Math.abs(k) < thick * 0.4;
          ctx.globalAlpha = alpha * fade * (inner && spread < 2 ? 1 : 0.85);
          ctx.fillStyle = inner && spread < 2 ? CORE : colors[Math.floor(Math.abs(k)) % colors.length];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    // Flecks of wind thrown off the end of the cut.
    if (t > SWEEP_MS * 0.6) {
      const q = Math.min(1, (t - SWEEP_MS * 0.6) / (visual.duration - SWEEP_MS * 0.6));
      for (let k = 0; k < 7; k++) {
        // Scattered off along the line of the cut, past its end.
        const a = A1 - 0.15 + Math.sin(k * 2.3) * 0.35;
        const d = r * 0.8 + q * (4 + ((k * 5) % 7) * 1.4);
        ctx.globalAlpha = 1 - q;
        ctx.fillStyle = k % 2 ? CORE : EDGE[1];
        const [x, y] = at(a, d);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.globalAlpha = 1;
  };
}
