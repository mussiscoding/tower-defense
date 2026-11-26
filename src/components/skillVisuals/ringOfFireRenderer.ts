import type { SkillVisual } from "../../types/GameState";

// Pixel-art Ring of Fire: an ember mark glows on the ground, then rings of
// flame bop outwards one after another, each flaring, licking up and dying to
// embers. 2 screen px per art pixel, canvas centred on the cast. Stateless:
// everything comes from the time and the visual's id.
export const RING_PX = 2;

// Timing, shared with the cast so each ring's damage lands as it bops.
export const RING_OF_FIRE_WINDUP_MS = 350;
export const RING_OF_FIRE_BEAT_MS = 180;
export const RING_OF_FIRE_RING_MS = 320; // how long each ring's flames linger
const PAD = 10; // room for flame tongues above the outer ring

const RAMP = ["#5a120c", "#d83a1a", "#ff8a1a", "#ffcc00", "#ffe680"];
const SCORCH = "#3a2010";

export const ringCanvasSize = (visual: SkillVisual) => 2 * (Math.ceil(visual.radius / RING_PX) + PAD);

const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0) / 4294967296;
};
const rnd = (a: number, b: number, c = 0) => {
  const x = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return x - Math.floor(x);
};

export function createRingOfFireRenderer(visual: SkillVisual) {
  const size = ringCanvasSize(visual);
  const c = size / 2;
  const band = (visual.width ?? 28) / RING_PX;
  const rings = Math.round(visual.radius / (visual.width ?? 28));
  const seed = hash(visual.id);

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = now - visual.startTime;
    ctx.clearRect(0, 0, size, size);
    if (t < 0) return;

    // Wind-up: an ember mark swelling and pulsing on the ground.
    if (t < RING_OF_FIRE_WINDUP_MS + 80) {
      const p = Math.min(1, t / RING_OF_FIRE_WINDUP_MS);
      const r = 1 + p * 3;
      const pulse = Math.floor(t / 70) % 2;
      for (let dy = -5; dy <= 5; dy++) {
        for (let dx = -5; dx <= 5; dx++) {
          const d = Math.hypot(dx, dy);
          if (d > r) continue;
          ctx.fillStyle = RAMP[Math.min(4, Math.floor((1 - d / r) * 3 + p * 1.5 + pulse * 0.5))];
          ctx.fillRect(c + dx, c + dy, 1, 1);
        }
      }
      // Sparks spiralling in towards the mark.
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + t / 120 + seed * 6;
        const d = (1 - p) * band * 1.5 + r + 1;
        ctx.fillStyle = RAMP[3 + (k % 2)];
        ctx.fillRect(Math.round(c + Math.cos(a) * d), Math.round(c + Math.sin(a) * d), 1, 1);
      }
    }

    for (let i = 0; i < rings; i++) {
      const age = t - RING_OF_FIRE_WINDUP_MS - i * RING_OF_FIRE_BEAT_MS;
      if (age < 0 || age > RING_OF_FIRE_RING_MS) continue;
      const f = age / RING_OF_FIRE_RING_MS;
      const inner = i * band;
      const outer = (i + 1) * band;
      const mid = (inner + outer) / 2;
      const half = (outer - inner) / 2;
      const flick = Math.floor(age / 50);

      // The band itself: hot at its centre line, flickering, cooling as it ages.
      for (let dy = -Math.ceil(outer); dy <= Math.ceil(outer); dy++) {
        for (let dx = -Math.ceil(outer); dx <= Math.ceil(outer); dx++) {
          const d = Math.hypot(dx, dy);
          if (d > outer || d < inner) continue;
          const edge = Math.abs(d - mid) / (half || 1);
          const heat = (1 - f * 1.25) * 1.15 - edge * 0.55 + (rnd(dx + seed, dy, flick + i * 17) - 0.5) * 0.5 + (age < 60 ? 0.2 : 0);
          if (heat < 0.08) {
            // Burnt ground left behind as the flames die.
            if (f > 0.5 && rnd(dx, dy, i) < 0.35) {
              ctx.globalAlpha = (1 - f) * 1.6;
              ctx.fillStyle = SCORCH;
              ctx.fillRect(c + dx, c + dy, 1, 1);
              ctx.globalAlpha = 1;
            }
            continue;
          }
          ctx.fillStyle = RAMP[Math.max(0, Math.min(4, Math.floor(heat * 4.2)))];
          ctx.fillRect(c + dx, c + dy, 1, 1);
        }
      }

      // Flame tongues licking up off the ring, shrinking as it burns out.
      const tongues = 10 + i * 8;
      for (let k = 0; k < tongues; k++) {
        const a = (k / tongues) * Math.PI * 2 + rnd(seed, k, i) * 0.4;
        const r = mid + (rnd(k, i, seed) - 0.5) * half * 1.4;
        const x = Math.round(c + Math.cos(a) * r);
        const y = Math.round(c + Math.sin(a) * r);
        const h = Math.round((2 + rnd(k, flick, i) * 4) * (1 - f));
        for (let j = 0; j < h; j++) {
          ctx.fillStyle = RAMP[Math.max(1, 4 - Math.floor((j / Math.max(1, h)) * 3) - (f > 0.5 ? 1 : 0))];
          ctx.fillRect(x, y - j - 1, 1, 1);
        }
      }

      // Embers drifting up as it dies.
      if (f > 0.4) {
        for (let k = 0; k < 6 + i * 2; k++) {
          const a = rnd(k, i, seed + 1) * Math.PI * 2;
          const r = mid + (rnd(k, i, seed + 2) - 0.5) * half * 2;
          const rise = (f - 0.4) * 14 * (0.6 + rnd(k, i, 3) * 0.6);
          ctx.globalAlpha = Math.min(1, (1 - f) * 3);
          ctx.fillStyle = k % 2 ? RAMP[3] : RAMP[2];
          ctx.fillRect(Math.round(c + Math.cos(a) * r), Math.round(c + Math.sin(a) * r - rise), 1, 1);
          ctx.globalAlpha = 1;
        }
      }
    }
  };
}
