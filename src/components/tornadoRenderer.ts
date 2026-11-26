import type { TornadoData } from "../types/GameState";

// Pixel-art Tornado: a standing funnel of wind streaks winding round it (bright
// in front, dim behind), narrow at the ground and swaying at the top, with a
// dust ring at its foot and leaves spiralling up. 2 screen px per art pixel.
export const TORNADO_PX = 2;
export const TORNADO_W = 44;
export const TORNADO_H = 64;
// Art-pixel row of the ground contact point; the canvas is placed so this sits on the tornado's position.
export const TORNADO_BASE_Y = TORNADO_H - 6;
const GROW_MS = 450;
const FADE_MS = 1200;

const FRONT = ["#ffffff", "#f4f4f8", "#dceaf8"];
const BACK = ["#7eacc4", "#5a6878"];
const BODY = "#c8ccd8";
const EDGE = "#7eacc4";
const DUST = ["#a8a898", "#8a6a40", "#c8ccd8"];
const LEAF = ["#7cb050", "#b8d878", "#5a8a3a"];

const STRANDS = 5;
const DUST_MOTES = 14;
const LEAVES = 5;

export function createTornadoRenderer(tornado: TornadoData) {
  const cx = TORNADO_W / 2;
  const height = TORNADO_BASE_Y - 2;
  const seed = [...tornado.id].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const dust = Array.from({ length: DUST_MOTES }, (_, i) => ({
    a: i * 2.39 + seed,
    r: 7 + ((i * 5 + seed) % 7),
    color: DUST[i % DUST.length],
  }));
  const leaves = Array.from({ length: LEAVES }, (_, i) => ({
    offset: i / LEAVES,
    a: i * 1.7 + seed,
    color: LEAF[i % LEAF.length],
  }));

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    ctx.clearRect(0, 0, TORNADO_W, TORNADO_H);
    const t = now - tornado.startTime;
    const left = tornado.duration - t;
    if (t < 0 || left <= 0) return;

    const grow = Math.min(1, t / GROW_MS);
    const fade = Math.min(1, left / FADE_MS);
    const top = Math.round(height * grow * (0.6 + 0.4 * fade));
    const spin = t / 140;

    const halfWidth = (h: number) =>
      2 + 15 * Math.pow(h / height, 1.3) * (0.5 + 0.5 * fade) + Math.sin(h * 0.7 + t / 90) * 0.8 * (h / height);
    const sway = (h: number) => Math.sin(t / 420 + h * 0.09) * 3.5 * (h / height);
    const put = (x: number, y: number, color: string, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    };

    // Dust ring kicked up round the foot; the back half first so the funnel covers it.
    const drawDust = (front: boolean) => {
      for (const m of dust) {
        const a = m.a + t / 260;
        if (Math.sin(a) > 0 !== front) continue;
        put(cx + Math.cos(a) * m.r * grow, TORNADO_BASE_Y + Math.sin(a) * m.r * 0.35, m.color, 0.85 * fade);
      }
    };
    drawDust(false);

    // Each row is a slice of a spinning cone: a faint body, silhouette edges, and
    // strands that twist as they climb. Back strands are dim, front ones bright.
    for (let h = 0; h <= top; h++) {
      const y = TORNADO_BASE_Y - h;
      const w = halfWidth(h);
      const x0 = cx + sway(h);
      const rowAlpha = fade * (h > top - 4 ? 0.5 : 1);

      ctx.globalAlpha = 0.22 * rowAlpha;
      ctx.fillStyle = BODY;
      ctx.fillRect(Math.round(x0 - w), y, Math.round(2 * w) + 1, 1);
      put(x0 - w, y, EDGE, 0.8 * rowAlpha);
      put(x0 + w, y, EDGE, 0.8 * rowAlpha);

      for (let k = 0; k < STRANDS; k++) {
        // Gaps travel up each strand so the wind reads as rising, not painted on.
        if (Math.sin((h + k * 7) * 0.45 - t / 70) < -0.45) continue;
        const a = spin * (1 + k * 0.06) + (k / STRANDS) * Math.PI * 2 + h * 0.22;
        const s = Math.sin(a);
        const x = x0 + Math.cos(a) * w;
        if (s > 0) {
          const c = FRONT[Math.min(FRONT.length - 1, Math.floor((1 - s) * FRONT.length))];
          put(x, y, c, rowAlpha);
          if (w > 6) put(x + (Math.cos(a + 0.3) * w - Math.cos(a) * w > 0 ? 1 : -1), y, c, 0.7 * rowAlpha);
        } else {
          put(x, y, BACK[h % 2], 0.6 * rowAlpha);
        }
      }
    }

    drawDust(true);

    // A churning cloud cap where the funnel meets the sky.
    if (top > 6) {
      const capX = cx + sway(top);
      const capW = halfWidth(top);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7 + t / 300;
        const px = capX + Math.cos(a) * capW * (0.4 + 0.6 * ((i * 37) % 10) / 10);
        const py = TORNADO_BASE_Y - top + Math.sin(a) * 2 - 1;
        const r = 2 + (i % 3);
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (dx * dx + dy * dy * 2 > r * r) continue;
            put(px + dx, py + dy, dy < 0 ? "#f4f4f8" : dy === 0 ? BODY : "#a0a4b0", 0.9 * fade);
          }
        }
      }
    }

    // Leaves caught in it, spiralling up and flung off the top.
    for (const leaf of leaves) {
      const p = ((t / 2600 + leaf.offset) % 1) * grow;
      const h = p * top;
      const a = leaf.a + t / 180;
      const w = halfWidth(h) + 2;
      const x = cx + sway(h) + Math.cos(a) * w;
      const y = TORNADO_BASE_Y - h;
      const alpha = fade * Math.min(1, (1 - p) * 5) * (Math.sin(a) > 0 ? 1 : 0.5);
      put(x, y, leaf.color, alpha);
      put(x + 1, y, "#33502a", alpha);
    }

    ctx.globalAlpha = 1;
  };
}
