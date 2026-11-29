import type { DragonData } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { DRAGON_BREATH_SHOW_MS, dragonPosition } from "../utils/gameLogic/dragon";

// Pixel-art Dragon, side-on and flying right: a red body with a golden belly,
// a long neck to a horned head whose jaw drops to breathe, flapping membrane
// wings and a swaying spade-tipped tail, drawn silhouette-first and outlined as
// one shape. Its breath streams from the jaw to the enemy it's burning. One
// field canvas, 2 screen px per art pixel.
export const DRAGON_PX = 2;
export const DRAGON_W = GAME_DIMENSIONS.WIDTH / DRAGON_PX;
export const DRAGON_H = GAME_DIMENSIONS.HEIGHT / DRAGON_PX;

const OUTLINE = "#1a1010";
const RAMP = ["#5a120c", "#d83a1a", "#ff8a1a", "#ffcc00", "#ffe680", "#ffffff"];
const SCALE = { dark: "#5a120c", main: "#d83a1a", light: "#ff8a1a" };
const BELLY = ["#ffcc00", "#ff8a1a"];
const HORN = "#ffe680";
const SIZE = 0.75; // drawn at three quarters of its designed size

type PixelMap = Map<string, string>;
type Pt = [number, number];

const put = (m: PixelMap, x: number, y: number, c: string) => m.set(`${Math.round(x)},${Math.round(y)}`, c);

function disc(m: PixelMap, cx: number, cy: number, r: number, color: (dx: number, dy: number) => string) {
  for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
    for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
      if (dx * dx + dy * dy <= r * r + 0.5) put(m, cx + dx, cy + dy, color(dx, dy));
    }
  }
}

function tri(m: PixelMap, a: Pt, b: Pt, c: Pt, color: (x: number, y: number) => string) {
  const s = (p: Pt, q: Pt, r: Pt) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
  for (let y = Math.floor(Math.min(a[1], b[1], c[1])); y <= Math.ceil(Math.max(a[1], b[1], c[1])); y++) {
    for (let x = Math.floor(Math.min(a[0], b[0], c[0])); x <= Math.ceil(Math.max(a[0], b[0], c[0])); x++) {
      const p: Pt = [x, y];
      const d1 = s(p, a, b);
      const d2 = s(p, b, c);
      const d3 = s(p, c, a);
      if ((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)) continue;
      put(m, x, y, color(x, y));
    }
  }
}

function line(m: PixelMap, a: Pt, b: Pt, c: string) {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])));
  for (let i = 0; i <= n; i++) put(m, a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, c);
}

/** One wing: a membrane between the arm bones, flapping with `lift` (-1 down to 1 up). */
function wing(m: PixelMap, bx: number, by: number, lift: number, far: boolean) {
  const shoulder: Pt = [bx + (far ? 3 : 0), by - 4];
  const elbow: Pt = [bx - 3 + (far ? 3 : 0), by - 6 - lift * 11];
  const tip: Pt = [bx - 11 + (far ? 3 : 0), by - 8 - lift * 18];
  const back: Pt = [bx - 12 + (far ? 3 : 0), by - 1 - lift * 4];
  const mid: Pt = [bx - 6 + (far ? 3 : 0), by - lift * 2];
  const skin = (x: number, y: number) => {
    const fold = Math.floor(x - y * 0.4) % 3 === 0;
    return far ? (fold ? SCALE.dark : SCALE.main) : fold ? SCALE.main : SCALE.light;
  };
  tri(m, shoulder, elbow, tip, skin);
  tri(m, shoulder, tip, back, skin);
  tri(m, shoulder, back, mid, skin);
  const bone = far ? OUTLINE : SCALE.dark;
  line(m, shoulder, elbow, bone);
  line(m, elbow, tip, bone);
  line(m, elbow, back, bone);
}

/** The dragon's pixels at (bx, by), art px, facing right. */
function dragonPixels(bx: number, by: number, now: number, breathing: boolean): PixelMap {
  const m: PixelMap = new Map();
  const flap = Math.sin(now / 130);

  wing(m, bx, by, flap * 0.9, true);

  // Tail: sways and tapers to a spade.
  let tail: Pt = [bx - 7, by + 1];
  for (let i = 0; i < 20; i++) {
    const t: Pt = [bx - 7 - i, by + 1 + i * 0.25 + Math.sin(i / 4 - now / 220) * (i / 9)];
    disc(m, t[0], t[1], Math.max(0.6, 2.6 - i / 8), (_dx, dy) => (dy < 0 ? SCALE.main : SCALE.dark));
    tail = t;
  }
  tri(m, [tail[0] + 1, tail[1] - 3], [tail[0] - 4, tail[1]], [tail[0] + 1, tail[1] + 3], () => SCALE.main);

  // Legs tucked under.
  for (const lx of [-3, 3]) {
    disc(m, bx + lx, by + 4, 1.6, () => SCALE.dark);
    put(m, bx + lx + 1, by + 6, HORN);
    put(m, bx + lx - 1, by + 6, HORN);
  }

  // Body: red back, golden banded belly.
  for (let dy = -5; dy <= 5; dy++) {
    for (let dx = -9; dx <= 9; dx++) {
      if ((dx / 9) ** 2 + (dy / 4.8) ** 2 > 1) continue;
      const c = dy >= 2 ? BELLY[Math.abs(dx) % 3 === 0 ? 1 : 0] : dy <= -3 ? SCALE.light : (dx + dy) % 4 === 0 ? SCALE.dark : SCALE.main;
      put(m, bx + dx, by + dy, c);
    }
  }

  // Neck curving up to the head.
  for (let i = 0; i <= 8; i++) {
    const q = i / 8;
    disc(m, bx + 7 + q * 6, by - 2 - q * 6 - Math.sin(q * Math.PI) * 1.5, 2.4 - q * 0.6, (_dx, dy) => (dy > 0 ? BELLY[0] : SCALE.main));
  }

  // Head: skull, snout, horns, eye; the jaw drops while it breathes.
  const hx = bx + 13;
  const hy = by - 10;
  for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 5; dx++) put(m, hx + dx, hy + dy, dy === 0 ? SCALE.light : SCALE.main);
  for (let dy = 1; dy < 3; dy++) for (let dx = 5; dx < 9; dx++) put(m, hx + dx, hy + dy, dy === 1 ? SCALE.light : SCALE.main);
  const jaw = breathing ? 2 : 0;
  for (let dx = 2; dx < 8; dx++) put(m, hx + dx, hy + 3 + jaw, BELLY[0]);
  if (breathing) for (let dx = 4; dx < 8; dx++) for (let j = 3; j < 3 + jaw; j++) put(m, hx + dx, hy + j, RAMP[3]);
  put(m, hx, hy - 1, HORN);
  put(m, hx - 1, hy - 2, HORN);
  put(m, hx - 2, hy - 2, HORN);
  put(m, hx + 2, hy - 1, HORN);
  put(m, hx + 1, hy - 2, HORN);
  put(m, hx + 3, hy + 1, RAMP[4]);
  put(m, hx + 8, hy + 1, OUTLINE); // nostril

  wing(m, bx, by, flap, false);
  return m;
}

const rnd = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function drawDragons(ctx: CanvasRenderingContext2D, dragons: DragonData[], now: number) {
  ctx.clearRect(0, 0, DRAGON_W, DRAGON_H);
  const dot = (x: number, y: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  };

  for (const d of dragons) {
    const pos = dragonPosition(d, now);
    const bx = pos.x / DRAGON_PX;
    const by = pos.y / DRAGON_PX;
    const sinceBreath = now - d.lastBreath;
    const breathing = sinceBreath < DRAGON_BREATH_SHOW_MS && d.breathX !== undefined;

    // Its shadow on the ground far below.
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = "#000";
    ctx.fillRect(Math.round(bx - 8), Math.round(by + 22), 16, 2);
    ctx.globalAlpha = 1;

    // Designed around the origin, then scaled down onto the field (many-to-one, so no gaps).
    const m: PixelMap = new Map();
    for (const [key, c] of dragonPixels(0, 0, now, breathing)) {
      const [x, y] = key.split(",").map(Number);
      put(m, bx + x * SIZE, by + y * SIZE, c);
    }
    for (const key of m.keys()) {
      const [x, y] = key.split(",").map(Number);
      for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (!m.has(`${x + ex},${y + ey}`)) dot(x + ex, y + ey, OUTLINE);
      }
    }
    for (const [key, c] of m) {
      const [x, y] = key.split(",").map(Number);
      dot(x, y, c);
    }

    // Breath: a widening stream of fire from the jaw to the target, white-hot at the mouth.
    if (breathing) {
      const mx = bx + 21 * SIZE; // the jaw
      const my = by - 6 * SIZE;
      const tx = d.breathX! / DRAGON_PX;
      const ty = d.breathY! / DRAGON_PX;
      const reach = Math.min(1, sinceBreath / 110);
      const fade = sinceBreath < 260 ? 1 : 1 - (sinceBreath - 260) / (DRAGON_BREATH_SHOW_MS - 260);
      const len = Math.hypot(tx - mx, ty - my);
      const nx = -(ty - my) / (len || 1);
      const ny = (tx - mx) / (len || 1);
      const flick = Math.floor(now / 45);
      ctx.globalAlpha = Math.max(0, fade);
      for (let k = 0; k < 220; k++) {
        const q = rnd(k, flick) * reach;
        // Hotter in the core of the stream and near the mouth.
        const off = rnd(flick, k) - 0.5;
        const spread = off * (3 + q * len * 0.55);
        const heat = (1 - q) * 1.1 - Math.abs(off) * 0.9 + (rnd(k + 7, flick) - 0.5) * 0.4;
        const c = RAMP[Math.max(1, Math.min(5, Math.floor(heat * 4.5) + 1))];
        dot(mx + (tx - mx) * q + nx * spread, my + (ty - my) * q + ny * spread, c);
      }
      // Flames bursting where it lands.
      if (reach >= 1) {
        for (let k = 0; k < 30; k++) {
          const a = rnd(k, flick + 1) * Math.PI * 2;
          const r = 2 + rnd(flick, k + 9) * 10;
          dot(tx + Math.cos(a) * r, ty + Math.sin(a) * r * 0.6 - rnd(k, 3) * 4, RAMP[2 + (k % 3)]);
        }
      }
      ctx.globalAlpha = 1;
    }
  }
}
