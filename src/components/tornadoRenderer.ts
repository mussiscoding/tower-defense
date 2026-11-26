import type { TornadoData } from "../types/GameState";

// Pixel-art Tornado, drawn like Vortex stood upright: stacked rings of wind,
// wider towards the top, each a few spinning arcs (bright in front, faint
// behind), plus a little dust at the foot. 2 screen px per art pixel.
export const TORNADO_PX = 2;
export const TORNADO_W = 40;
export const TORNADO_H = 38;
// Art-pixel row of the ground contact point; the canvas is placed so this sits on the tornado's position.
export const TORNADO_BASE_Y = TORNADO_H - 3;
const GROW_MS = 350;
const FADE_MS = 800;

const RINGS = 10;
const RING_GAP = 3.2;
const COLORS = ["#ffffff", "#f4f4f8", "#c8ccd8", "#7eacc4"];
const DUST = "#a8a898";
const DEBRIS = ["#ffffff", "#f4f4f8", "#f4f4f8", "#c8ccd8"];
const DEBRIS_RATE = 32; // per second

interface Debris {
  h: number; // art px above the foot
  ang: number;
  out: number; // art px outside the funnel's edge
  spin: number; // rad/s
  rise: number; // art px/s
  age: number;
  life: number;
  size: number;
  color: string;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function createTornadoRenderer(tornado: TornadoData) {
  const cx = TORNADO_W / 2;
  const debris: Debris[] = [];
  let last = 0;
  let carry = 0;

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    ctx.clearRect(0, 0, TORNADO_W, TORNADO_H);
    const t = now - tornado.startTime;
    const left = tornado.duration - t;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    if (t < 0 || left <= 0) return;

    const grow = Math.min(1, t / GROW_MS);
    const fade = Math.min(1, left / FADE_MS);
    const put = (x: number, y: number, color: string, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    };

    const topH = (RINGS - 1) * RING_GAP;
    const centreX = (h: number) => cx + Math.sin(t / 380 + (h / RING_GAP) * 0.5) * 2.5 * (h / topH);
    const radiusX = (h: number) => 2 + (h / topH) * 11;

    // Debris: loose specks circling just outside the funnel, drifting up and
    // flung outwards, so the edge looks messy rather than drawn.
    carry += dt * DEBRIS_RATE * grow * fade;
    for (; carry >= 1; carry--) {
      debris.push({
        h: rand(0, topH), ang: rand(0, Math.PI * 2), out: rand(2, 6),
        spin: rand(5, 9), rise: rand(4, 12), age: 0, life: rand(0.6, 1.3),
        size: Math.random() < 0.2 ? 2 : 1, color: DEBRIS[Math.floor(Math.random() * DEBRIS.length)],
      });
    }
    const drawDebris = (front: boolean) => {
      for (const d of debris) {
        if (Math.sin(d.ang) > 0 !== front) continue;
        const k = d.age / d.life;
        const r = radiusX(Math.min(d.h, topH)) + d.out;
        const x = centreX(d.h) + Math.cos(d.ang) * r;
        const y = TORNADO_BASE_Y - 1 - d.h + Math.sin(d.ang) * (1 + r * 0.12);
        const alpha = fade * Math.min(1, k * 6, (1 - k) * 3) * (front ? 1 : 0.5);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = d.color;
        ctx.fillRect(Math.round(x), Math.round(y), d.size, d.size);
      }
    };
    drawDebris(false);

    for (let i = 0; i < RINGS * grow; i++) {
      const s = i / (RINGS - 1);
      const y = TORNADO_BASE_Y - 1 - i * RING_GAP;
      const x0 = centreX(i * RING_GAP);
      const rx = radiusX(i * RING_GAP);
      const ry = 0.8 + s * 1.4;
      const spin = t / (110 + i * 12) + i * 0.9;
      // Two arcs per ring, each nearly halfway round, with only a short faded tail.
      // Front arcs are two pixels thick so the funnel reads at a glance.
      for (let k = 0; k < 2; k++) {
        for (let a = 0; a < 2.7; a += 0.8 / rx) {
          const ang = spin + k * Math.PI + a;
          const front = Math.sin(ang) > 0;
          const alpha = fade * (front ? 1 : 0.6) * Math.min(1, a / 0.8);
          const color = COLORS[front ? Math.min(2, Math.floor(s * 3)) : 3];
          const x = x0 + Math.cos(ang) * rx;
          const yy = y + Math.sin(ang) * ry;
          put(x, yy, color, alpha);
          if (front) put(x, yy + 1, COLORS[Math.min(3, Math.floor(s * 3) + 1)], alpha);
        }
      }
    }

    drawDebris(true);
    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      d.age += dt;
      d.ang += d.spin * dt;
      d.h += d.rise * dt;
      d.out += 9 * dt;
      if (d.age >= d.life) debris.splice(i, 1);
    }

    // A few specks of dust whipped round the foot.
    for (let d = 0; d < 5; d++) {
      const ang = t / 200 + d * 1.26;
      put(cx + Math.cos(ang) * 5 * grow, TORNADO_BASE_Y + Math.sin(ang) * 1.5, DUST, 0.7 * fade);
    }

    ctx.globalAlpha = 1;
  };
}
