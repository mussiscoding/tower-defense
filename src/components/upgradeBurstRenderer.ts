import type { UpgradeAnimation } from "../types/GameState";
import type { ElementType } from "../data/elements";

// Pixel-art "power up" on a mage: a shockwave ring on the ground and the
// element's particles spiralling up around it. 2 screen px per art pixel,
// on a square canvas centred on the mage.
export const BURST_PX = 2;
export const BURST_SIZE = 64; // art px (128 screen px)
const C = BURST_SIZE / 2;
const FEET = 7; // art px from the burst centre down to the mage's feet
const RING_MS = 320;

const RAMPS: Record<ElementType, string[]> = {
  fire: ["#ffe680", "#ffcc00", "#ff8a1a", "#d83a1a"],
  ice: ["#ffffff", "#f4f4f8", "#bfe0ff", "#6fa8e8"],
  earth: ["#b8d878", "#7cb050", "#5a8a3a", "#8a6030"],
  air: ["#ffffff", "#f4f4f8", "#c8ccd8", "#7eacc4"],
};

interface Mote {
  ang: number;
  rad: number;
  y: number;
  vy: number;
  spin: number;
  age: number;
  life: number;
  size: number;
}

export function createUpgradeBurstRenderer(anim: UpgradeAnimation) {
  const ramp = RAMPS[anim.elementType];
  const motes: Mote[] = Array.from({ length: 28 }, (_, i) => ({
    ang: (i / 28) * Math.PI * 2,
    rad: 7 + Math.random() * 5,
    y: C + FEET - Math.random() * 3,
    vy: -(28 + Math.random() * 30),
    spin: (Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 2),
    age: -Math.random() * 0.25, // staggered start
    life: 0.7 + Math.random() * 0.5,
    size: Math.random() < 0.25 ? 2 : 1,
  }));
  let last = 0;

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = now - anim.startTime;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    ctx.clearRect(0, 0, BURST_SIZE, BURST_SIZE);
    if (t < 0 || t > anim.duration) return;

    // Shockwave ring on the ground, squashed for perspective.
    if (t < RING_MS) {
      const p = t / RING_MS;
      const r = 4 + 24 * (1 - (1 - p) ** 2);
      ctx.globalAlpha = 1 - p;
      for (let a = 0; a < Math.PI * 2; a += 0.6 / r) {
        const x = Math.round(C + Math.cos(a) * r);
        const y = Math.round(C + FEET + Math.sin(a) * r * 0.4);
        ctx.fillStyle = Math.sin(a) > 0 ? ramp[1] : ramp[2];
        ctx.fillRect(x, y, 1, 1);
      }
      ctx.globalAlpha = 1;
    }

    // Bright flash on the mage as it powers up.
    if (t < 140) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(C - 2, C, 5, 1);
      ctx.fillRect(C, C - 2, 1, 5);
    }

    // Motes spiralling up around the mage, cooling down the element's ramp.
    for (const m of motes) {
      m.age += dt;
      if (m.age < 0 || m.age > m.life) continue;
      m.ang += m.spin * dt;
      m.rad *= 1 - 0.5 * dt;
      m.y += m.vy * dt;
      m.vy *= 1 - 0.8 * dt;
      const f = m.age / m.life;
      const x = C + Math.cos(m.ang) * m.rad;
      const y = m.y + Math.sin(m.ang) * m.rad * 0.4;
      ctx.globalAlpha = 1 - f * f;
      ctx.fillStyle = ramp[Math.min(ramp.length - 1, Math.floor(f * ramp.length))];
      ctx.fillRect(Math.round(x), Math.round(y), m.size, m.size);
    }
    ctx.globalAlpha = 1;
  };
}
