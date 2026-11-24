import type { ElementType } from "../data/elements";

// Ambient particles round each mage, tuned on sprite-demo/mages.html.
// Coordinates are sprite pixels of the 80px mage frame.

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  wiggle: number;
  color: string;
  len?: number;
}

interface Emitter {
  rate: number; // particles per second
  spawn: (frame: MageFrame) => Omit<Particle, "age">;
  color?: (p: Particle, t: number) => string;
  alpha?: (p: Particle, t: number) => number;
  update?: (p: Particle, dt: number) => void;
  dead?: (p: Particle) => boolean;
  draw?: (ctx: CanvasRenderingContext2D, p: Particle, k: number) => void;
}

export const MAGE_FRAMES = [
  "Idle", "Attack1", "Attack2", "Attack3", "Attack4", "Attack5", "Attack6", "Attack7", "Attack7",
] as const;
export type MageFrame = (typeof MAGE_FRAMES)[number];

// Measured from the idle frame.
const HEAD = { x0: 10, x1: 34, y0: 12, y1: 24 };
const FEET = { x0: 8, x1: 40, y: 79 };
// Staff head (the curl) per frame, measured from the wood pixels of each frame
// (bottom-aligned, as MageSprite draws them).
const STAFF: Record<MageFrame, { x0: number; x1: number; y0: number; y1: number }> = {
  Idle: { x0: 43, x1: 54, y0: 27, y1: 35 },
  Attack1: { x0: 57, x1: 69, y0: 25, y1: 33 },
  Attack2: { x0: 56, x1: 67, y0: 19, y1: 27 },
  Attack3: { x0: 39, x1: 51, y0: 12, y1: 20 },
  Attack4: { x0: 39, x1: 51, y0: 10, y1: 18 },
  Attack5: { x0: 65, x1: 78, y0: 25, y1: 33 },
  Attack6: { x0: 63, x1: 75, y0: 27, y1: 35 },
  Attack7: { x0: 54, x1: 66, y0: 19, y1: 27 },
};

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(Math.random() * arr.length)];

const FIRE_STOPS = ["#ffe680", "#ffcc00", "#ff8a1a", "#d83a1a"];

const EMITTERS: Record<ElementType, Emitter> = {
  fire: {
    // Embers rising off the hair, cooling from yellow to red.
    rate: 9,
    spawn: () => ({
      x: rand(HEAD.x0, HEAD.x1), y: rand(HEAD.y0, HEAD.y1),
      vx: rand(-2, 2), vy: rand(-22, -12), life: rand(0.7, 1.4),
      wiggle: rand(0, 6), size: Math.random() < 0.2 ? 2 : 1, color: FIRE_STOPS[0],
    }),
    color: (_p, t) => FIRE_STOPS[Math.min(FIRE_STOPS.length - 1, Math.floor(t * FIRE_STOPS.length))],
    update: (p, dt) => { p.x += Math.sin(p.age * 8 + p.wiggle) * 6 * dt; },
  },
  ice: {
    // Snow shed from the staff head, following it through the attack.
    rate: 5,
    spawn: (frame) => {
      const b = STAFF[frame];
      return {
        x: rand(b.x0 - 3, b.x1 + 3), y: rand(b.y0 - 2, b.y1 + 2),
        vx: rand(-2, 2), vy: rand(2, 6), life: rand(1.2, 2.2),
        wiggle: rand(0, 6), size: Math.random() < 0.2 ? 2 : 1,
        color: pick(["#f4f4f8", "#f4f4f8", "#bfe0ff"]),
      };
    },
    alpha: (p, t) => Math.min(1, t * 6, (1 - t) * 4) * (0.7 + 0.3 * Math.sin(p.wiggle + t * 40)),
    update: (p, dt) => { p.x += Math.sin(p.age * 3 + p.wiggle) * 4 * dt; },
  },
  earth: {
    // Pebbles hop up from the ground round the feet and fall back, drifting outward.
    rate: 5,
    spawn: () => {
      const x = rand(FEET.x0 - 10, FEET.x1 + 10);
      const out = (x - (FEET.x0 + FEET.x1) / 2) / ((FEET.x1 - FEET.x0) / 2 + 10);
      return {
        x, y: FEET.y, vx: out * 8 + rand(-2, 2), vy: rand(-42, -30),
        life: 2, wiggle: 0, size: 2, color: pick(["#8a6030", "#6a4020", "#6a4020", "#3a2010"]),
      };
    },
    alpha: () => 1,
    update: (p, dt) => { p.vy += 90 * dt; },
    dead: (p) => p.age > 0.1 && p.y > FEET.y,
  },
  air: {
    // Thin wind streaks blowing past.
    rate: 2,
    spawn: () => ({
      x: rand(-6, 20), y: rand(20, 72), vx: rand(25, 40), vy: 0,
      life: rand(0.9, 1.3), len: Math.floor(rand(3, 6)), wiggle: rand(0, 6), size: 1, color: "#f4f4f8",
    }),
    alpha: (_p, t) => 0.75 * Math.sin(Math.PI * t),
    update: (p, dt) => { p.y += Math.sin(p.age * 6 + p.wiggle) * 2 * dt; },
    draw: (ctx, p, k) =>
      ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.round(p.len! * k * 0.6), Math.max(1, Math.round(k / 2))),
  },
};

export class ParticleSystem {
  private parts: Particle[] = [];
  private carry = 0;
  private emitter: Emitter;

  constructor(element: ElementType) {
    this.emitter = EMITTERS[element];
  }

  step(dt: number, frame: MageFrame) {
    const e = this.emitter;
    this.carry += e.rate * dt;
    while (this.carry >= 1) {
      this.carry--;
      this.parts.push({ ...e.spawn(frame), age: 0 });
    }
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      e.update?.(p, dt);
      if (p.age >= p.life || e.dead?.(p)) this.parts.splice(i, 1);
    }
  }

  // k: particle size in sprite pixels per particle "pixel".
  draw(ctx: CanvasRenderingContext2D, k: number) {
    const e = this.emitter;
    for (const p of this.parts) {
      const t = Math.min(1, p.age / p.life);
      ctx.globalAlpha = Math.max(0, e.alpha ? e.alpha(p, t) : 1 - t * t);
      ctx.fillStyle = e.color ? e.color(p, t) : p.color;
      if (e.draw) e.draw(ctx, p, k);
      else ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size * k, p.size * k);
    }
    ctx.globalAlpha = 1;
  }
}
