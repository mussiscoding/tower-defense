import type { VortexData } from "../types/GameState";

// Pixel-art Vortex: three spiral arms of wind turning counter-clockwise, with
// dust, leaves and wisps sucked in towards the eye. 2 screen px per art pixel
// on a canvas centred on the vortex; squashed vertically for the ground plane.
export const VORTEX_PX = 2;
const PAD = 4;
const SQUASH = 0.6;
const OPEN_MS = 300;
const CLOSE_MS = 300;

const ARM = ["#ffffff", "#f4f4f8", "#c8ccd8", "#7eacc4"];
const MOTES = ["#f4f4f8", "#c8ccd8", "#7cb050", "#8a6030"];

export const vortexCanvasSize = (v: VortexData) => 2 * (Math.ceil(v.radius / VORTEX_PX) + PAD);

interface Mote {
  ang: number;
  r: number;
  color: string;
}

export function createVortexRenderer(vortex: VortexData) {
  const size = vortexCanvasSize(vortex);
  const c = size / 2;
  const R = vortex.radius / VORTEX_PX;
  const motes: Mote[] = [];
  const gusts = Array.from({ length: 9 }, (_, i) => ({ r: 0.25 + (i / 9) * 0.7, a: i * 2.4 }));
  let last = 0;
  let carry = 0;

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const t = now - vortex.startTime;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    ctx.clearRect(0, 0, size, size);
    const left = vortex.duration - t;
    if (t < 0 || left <= 0) return;

    const open = Math.min(1, t / OPEN_MS);
    const fade = Math.min(1, left / CLOSE_MS);
    const reach = R * open;
    const spin = -t / 260; // counter-clockwise

    // A faint eye at the centre.
    ctx.globalAlpha = 0.35 * fade;
    ctx.fillStyle = "#5a6878";
    ctx.fillRect(c - 2, c - 1, 5, 3);
    ctx.fillRect(c - 1, c - 2, 3, 5);

    // Spiral arms, three pixels thick through the middle, fading out at the rim.
    for (let k = 0; k < 3; k++) {
      for (let s = 0.04; s <= 1; s += 0.5 / Math.max(8, reach)) {
        const r = reach * s;
        const a = spin + (k / 3) * Math.PI * 2 + s * 4.2;
        const thick = s > 0.15 && s < 0.8 ? 1 : 0;
        ctx.globalAlpha = fade * (s < 0.85 ? 0.9 : (1 - s) / 0.15) * 0.9;
        ctx.fillStyle = ARM[Math.min(ARM.length - 1, Math.floor(s * ARM.length))];
        for (let w = -thick; w <= thick; w++) {
          const rr = r + w;
          ctx.fillRect(Math.round(c + Math.cos(a) * rr), Math.round(c + Math.sin(a) * rr * SQUASH), 1, 1);
        }
      }
    }

    // Gusts: short arcs circling between the arms, fastest near the eye.
    for (let g = 0; g < gusts.length; g++) {
      const gust = gusts[g];
      const r = reach * gust.r;
      const a0 = gust.a - (t / 1000) * (2 + 3 / gust.r);
      ctx.globalAlpha = fade * 0.55;
      ctx.fillStyle = g % 2 ? ARM[1] : ARM[2];
      for (let a = 0; a < 0.7; a += 0.7 / Math.max(4, r * 0.7)) {
        ctx.fillRect(Math.round(c + Math.cos(a0 + a) * r), Math.round(c + Math.sin(a0 + a) * r * SQUASH), 1, 1);
      }
    }

    // Debris sucked in from the rim, spiralling faster as it nears the eye.
    carry += (left > CLOSE_MS ? 22 : 0) * dt;
    while (carry >= 1) {
      carry--;
      motes.push({ ang: Math.random() * Math.PI * 2, r: R * (0.9 + Math.random() * 0.15), color: MOTES[Math.floor(Math.random() * MOTES.length)] });
    }
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i];
      m.ang -= (1.5 + 3 * (R / Math.max(2, m.r))) * dt * 0.6;
      m.r -= (10 + R * 0.6) * dt;
      if (m.r < 2) {
        motes.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = fade * Math.min(1, m.r / 6);
      ctx.fillStyle = m.color;
      ctx.fillRect(Math.round(c + Math.cos(m.ang) * m.r), Math.round(c + Math.sin(m.ang) * m.r * SQUASH), 1, 1);
    }
    ctx.globalAlpha = 1;
  };
}
