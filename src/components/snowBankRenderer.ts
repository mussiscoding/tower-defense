import type { SnowBankData } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { getSnowBankYExtent } from "../utils/gameLogic/snowBank";

// Pixel-art snow bank, drawn at 2 screen px per art pixel. The canvas is the
// bank's 40px band plus a margin for lumpy edges and flakes.
export const SNOW_PX = 2;
export const SNOW_CANVAS_W = 32; // art px (64 screen px), band centred
const H = GAME_DIMENSIONS.HEIGHT / SNOW_PX;
const CENTRE = SNOW_CANVAS_W / 2;

const WHITE = "#f4f4f8";
const BRIGHT = "#ffffff";
const MID = "#dceaf8";
const SHADE = "#bfe0ff";
const RIM = "#6fa8e8";
const RIM_DARK = "#4a6ad0";

const seeded = (id: string) => {
  let seed = 0;
  for (let i = 0; i < id.length; i++) seed = ((seed << 5) - seed + id.charCodeAt(i)) | 0;
  return () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return (seed % 10000) / 10000;
  };
};

interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
}

/**
 * Static snow: overlapping round mounds, each lower one in front of the one
 * above, shaded as domes lit from the upper left, with a rim and a ground shadow.
 */
function paintSnow(id: string): { canvas: HTMLCanvasElement; sparkles: [number, number, number][] } {
  const rand = seeded(id);
  const canvas = document.createElement("canvas");
  canvas.width = SNOW_CANVAS_W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const W = SNOW_CANVAS_W;
  const tone: (string | null)[] = new Array(W * H).fill(null);

  for (let cy = -4; cy < H + 8; ) {
    const big = rand() < 0.2;
    const rx = (big ? 10 : 7.5) + rand() * 2.5;
    const ry = (big ? 8 : 5) + rand() * 3;
    const cx = CENTRE + (rand() - 0.5) * 5;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      if (y < 0 || y >= H) continue;
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x - cx) / rx;
        const ny = (y - cy) / ry;
        if (nx * nx + ny * ny > 1) continue;
        // Lit from the upper left; dithered so the tones break up like snow.
        const lum = 0.62 - 0.38 * nx - 0.42 * ny + (rand() - 0.5) * 0.14;
        tone[y * W + x] = lum > 0.95 ? BRIGHT : lum > 0.55 ? WHITE : lum > 0.3 ? MID : SHADE;
      }
    }
    cy += ry * (0.9 + rand() * 0.4);
  }

  const filled = (x: number, y: number) => x >= 0 && x < W && y >= 0 && y < H && tone[y * W + x] !== null;
  const out: [number, number, string][] = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (filled(x, y)) continue;
      if (filled(x - 1, y) || filled(x, y - 1)) out.push([x, y, RIM_DARK]);
      else if (filled(x + 1, y) || filled(x, y + 1)) out.push([x, y, RIM]);
    }
  }
  // Ground shadow two pixels out on the shaded side.
  for (let y = 0; y < H; y++) {
    for (let x = W - 1; x >= 2; x--) {
      if (filled(x - 2, y) && !filled(x, y) && !filled(x - 1, y)) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.18)";
        ctx.fillRect(x, y, 2, 1);
        break;
      }
    }
  }
  for (const [x, y, c] of out) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, 1, 1);
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const c = tone[y * W + x];
      if (c) {
        ctx.fillStyle = c;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  const sparkles: [number, number, number][] = [];
  while (sparkles.length < 40) {
    const x = Math.floor(rand() * W);
    const y = Math.floor(rand() * H);
    if (filled(x - 1, y) && filled(x + 1, y) && filled(x, y - 1) && filled(x, y + 1)) {
      sparkles.push([x, y, rand() * Math.PI * 2]);
    }
  }
  return { canvas, sparkles };
}

export function createSnowBankRenderer(bank: SnowBankData) {
  const { canvas: snow, sparkles } = paintSnow(bank.id);
  const rand = seeded(bank.id + "j");
  const jag = Array.from({ length: SNOW_CANVAS_W }, () => Math.floor(rand() * 4));
  const flakes: Flake[] = [];
  let last = 0;
  const carry = { fall: 0, front: 0, melt: 0 };

  const spawn = (f: Omit<Flake, "age">) => flakes.push({ ...f, age: 0 });
  const r = (a: number, b: number) => a + Math.random() * (b - a);
  const bandX = () => r(CENTRE - 10, CENTRE + 10);

  return function draw(ctx: CanvasRenderingContext2D, now: number) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    const ext = getSnowBankYExtent(bank, now);
    const top = ext.top / SNOW_PX;
    const bottom = ext.bottom / SNOW_PX;
    const growing = bottom < H - 0.5;
    const melting = top > 0.5;

    ctx.clearRect(0, 0, SNOW_CANVAS_W, H);
    const y0 = Math.max(0, Math.floor(top));
    const y1 = Math.min(H, Math.ceil(bottom));
    if (y1 > y0) {
      ctx.drawImage(snow, 0, y0, SNOW_CANVAS_W, y1 - y0, 0, y0, SNOW_CANVAS_W, y1 - y0);
      // Ragged leading edges rather than a straight cut.
      for (let x = 0; x < SNOW_CANVAS_W; x++) {
        if (growing) ctx.clearRect(x, y1 - jag[x], 1, jag[x]);
        if (melting) ctx.clearRect(x, y0, 1, jag[(x + 7) % SNOW_CANVAS_W]);
      }
      for (const [x, y, phase] of sparkles) {
        if (y < y0 + 3 || y > y1 - 4) continue;
        if (Math.sin(now / 180 + phase * 7) > 0.93) {
          ctx.fillStyle = BRIGHT;
          ctx.fillRect(x, y - 1, 1, 3);
          ctx.fillRect(x - 1, y, 3, 1);
        }
      }
    }

    // Light snowfall over the bank, snow pouring in at the growing front,
    // and puffs blowing off the top as it breaks up.
    carry.fall += 8 * dt;
    while (carry.fall >= 1) {
      carry.fall--;
      spawn({ x: bandX(), y: r(-4, y1), vx: 0, vy: r(12, 22), life: r(1, 2), color: pick(WHITE, SHADE) });
    }
    if (growing) {
      carry.front += 60 * dt;
      while (carry.front >= 1) {
        carry.front--;
        spawn({ x: bandX(), y: y1 - r(4, 16), vx: r(-3, 3), vy: r(40, 70), life: r(0.15, 0.3), color: pick(WHITE, BRIGHT) });
      }
    }
    if (melting && y0 < H) {
      carry.melt += 45 * dt;
      while (carry.melt >= 1) {
        carry.melt--;
        const x = bandX();
        spawn({ x, y: y0 + r(0, 3), vx: (x - CENTRE) * r(1, 2.5), vy: r(-14, 2), life: r(0.4, 0.9), color: pick(WHITE, SHADE) });
      }
    }

    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      f.age += dt;
      f.x += f.vx * dt + Math.sin(f.age * 4 + f.y) * 3 * dt;
      f.y += f.vy * dt;
      if (f.age >= f.life || f.y > H) {
        flakes.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = 1 - (f.age / f.life) ** 2;
      ctx.fillStyle = f.color;
      ctx.fillRect(Math.round(f.x), Math.round(f.y), 1, 1);
    }
    ctx.globalAlpha = 1;
  };
}

const pick = <T,>(...xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
