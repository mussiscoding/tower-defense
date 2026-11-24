import type { ConeEffect } from "../types/GameState";

// Pixel-art Flame Burst: a jet of fire out of the hit enemy, filling the cone,
// then cooling and guttering out. Drawn at 2 screen px per art pixel on a
// square canvas centred on the cone's origin.
export const FLAME_PX = 2;
export const FLAME_DURATION = 550;
const PAD = 8; // art px of room for tongues and embers past the cone's edge

const FRONT_MS = 120; // flame front reaches full range
const COOL_START = 180; // then it starts burning out

const RAMP = ["#5a120c", "#d83a1a", "#ff8a1a", "#ffcc00", "#ffe680"];
const SMOKE = ["#5a6878", "#3a4450"];

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  colors: string[];
}

export const flameCanvasSize = (effect: ConeEffect) => 2 * (Math.ceil(effect.range / FLAME_PX) + PAD);

// Cheap deterministic per-pixel noise in [0, 1).
const hash = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};

export function createFlameBurstRenderer(effect: ConeEffect) {
  const size = flameCanvasSize(effect);
  const c = size / 2;
  const range = effect.range / FLAME_PX;
  const half = effect.spreadAngle / 2;
  const cos = Math.cos(-effect.direction);
  const sin = Math.sin(-effect.direction);
  const bits: Bit[] = [];
  let last = 0;
  let embers = 0;

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = now - effect.startTime;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    ctx.clearRect(0, 0, size, size);
    if (t < 0 || t > FLAME_DURATION) return;

    const front = range * (1 - (1 - Math.min(1, t / FRONT_MS)) ** 3);
    const cool = Math.max(0, (t - COOL_START) / (FLAME_DURATION - COOL_START));
    const tick = Math.floor(t / 45); // flicker rate

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        // Into the cone's own frame: +u along the burst, v across it.
        const px = x - c + 0.5;
        const py = y - c + 0.5;
        const u = px * cos - py * sin;
        const v = px * sin + py * cos;
        const r = Math.hypot(u, v);
        if (r < 0.5 || u <= 0) continue;
        const ang = Math.abs(Math.atan2(v, u));
        if (ang > half * 1.15) continue;
        // Tongues: each thin band across the cone reaches its own distance, and
        // the heat noise is stretched along the burst so it streaks outward.
        const band = Math.floor(v / 1.5);
        const reach = front * (0.75 + 0.4 * hash(0, band, tick)) * (1 - 0.5 * Math.max(0, ang / half - 0.75));
        if (r > reach) continue;
        const streak = hash(Math.floor(u / 5), band, tick) - 0.5;
        const heat = 1 - r / reach + streak * 0.3 + (hash(x, y, tick) - 0.5) * 0.08 - cool * 1.3;
        if (heat < 0.05) continue;
        ctx.fillStyle = RAMP[Math.min(RAMP.length - 1, Math.floor(heat * RAMP.length))];
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // White-hot flash at the source as it bursts.
    if (t < 90) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(c - 1, c - 1, 3, 3);
    }

    // Embers spraying out along the cone while it burns; smoke as it dies.
    embers += (t < COOL_START + 100 ? 120 : 0) * dt;
    while (embers >= 1) {
      embers--;
      const a = effect.direction + (Math.random() - 0.5) * effect.spreadAngle;
      const sp = 40 + Math.random() * 60;
      bits.push({ x: c, y: c, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, age: 0, life: 0.25 + Math.random() * 0.25, colors: ["#ffe680", "#ffcc00", "#ff8a1a", "#d83a1a"] });
    }
    if (t > COOL_START && Math.random() < dt * 25) {
      const a = effect.direction + (Math.random() - 0.5) * effect.spreadAngle;
      const r = Math.random() * range * 0.8;
      bits.push({ x: c + Math.cos(a) * r, y: c + Math.sin(a) * r, vx: (Math.random() - 0.5) * 6, vy: -10 - Math.random() * 10, age: 0, life: 0.4, colors: SMOKE });
    }
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.age += dt;
      b.vx *= 1 - 2.5 * dt;
      b.vy *= 1 - 2.5 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.age >= b.life) {
        bits.splice(i, 1);
        continue;
      }
      const f = b.age / b.life;
      ctx.globalAlpha = 1 - f * f;
      ctx.fillStyle = b.colors[Math.min(b.colors.length - 1, Math.floor(f * b.colors.length))];
      ctx.fillRect(Math.round(b.x), Math.round(b.y), 1, 1);
    }
    ctx.globalAlpha = 1;
  };
}
