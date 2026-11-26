import type { Arrow } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";

// Pixel-art projectiles for every arrow, drawn on one canvas over the field at
// 2 screen px per art pixel, with trails and a small burst on impact.
export const PROJ_PX = 2;
export const PROJ_W = GAME_DIMENSIONS.WIDTH / PROJ_PX;
export const PROJ_H = GAME_DIMENSIONS.HEIGHT / PROJ_PX;

type Kind = "fire" | "ice" | "earth" | "air" | "madness" | "fatal_bonds";
type Pix = [s: number, n: number, color: string];

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  age: number;
  life: number;
  color: string;
}

const OUTLINE = "#1a1010";

// Shapes in (along travel, across travel) art pixels, centred on the arrow.
const ICE_SHARD: Pix[] = (() => {
  const px: Pix[] = [];
  const widths: Record<number, number> = { 5: 0, 4: 0, 3: 1, 2: 1, 1: 2, 0: 2, [-1]: 1, [-2]: 1, [-3]: 0, [-4]: 0 };
  for (const [sk, w] of Object.entries(widths)) {
    const s = Number(sk);
    for (let n = -w; n <= w; n++) {
      const c = s >= 4 ? "#f4f4f8" : n < 0 ? "#bfe0ff" : n === 0 && s >= -1 ? "#f4f4f8" : "#6fa8e8";
      px.push([s, n, c]);
    }
  }
  return px;
})();

const AIR_BLADE: Pix[] = (() => {
  const px: Pix[] = [];
  for (let k = -4; k <= 4; k++) {
    const s = Math.round(2 - (k * k) / 4);
    px.push([s, k, "#f4f4f8"], [s - 1, k, Math.abs(k) >= 3 ? "#f4f4f8" : "#c8ccd8"]);
  }
  return px;
})();

const ROCK_MASK = ["..XXX..", ".XXXXX.", "XXXXXXX", "XXXXXXX", "XXXXXX.", ".XXXX..", "..XX..."];
const SKULL = [".WWWWg.", "WWWWWWg", "WEEWEEg", "WEEWEEg", "WWWgWWg", ".WWWWg.", ".W.W.g."];

const FIRE_TAIL = ["#ffcc00", "#ff8a1a", "#ff8a1a", "#d83a1a", "#d83a1a", "#5a120c"];

/** A spinning purple Madness orb (also used for the air mage's Madness charge). */
export function madnessOrbPixels(cx: number, cy: number, radius: number, now: number): [number, number, string][] {
  const px: [number, number, string][] = [];
  const r = Math.ceil(radius);
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const d = Math.hypot(i, j);
    if (d > radius) continue;
    const spin = Math.sin(Math.atan2(j, i) * 2 + now / 60) > 0.3;
    px.push([cx + i, cy + j, d < radius * 0.38 ? "#f4f4f8" : spin ? "#a355c9" : "#7c2ea3"]);
  }
  return px;
}

/** Fill pixels with a one-pixel outline wherever they meet empty space. */
export function drawOutlined(ctx: CanvasRenderingContext2D, pixels: [number, number, string][], outline = "#1a1010") {
  const filled = new Set(pixels.map(([x, y]) => `${x},${y}`));
  ctx.fillStyle = outline;
  for (const [x, y] of pixels) {
    for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!filled.has(`${x + ex},${y + ey}`)) ctx.fillRect(x + ex, y + ey, 1, 1);
    }
  }
  for (const [x, y, col] of pixels) {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, 1, 1);
  }
}

const kindOf = (a: Arrow): Kind => a.projectile ?? a.elementType;

const BURST: Record<Kind, string[]> = {
  fire: ["#ffcc00", "#ff8a1a", "#d83a1a"],
  ice: ["#f4f4f8", "#bfe0ff", "#6fa8e8"],
  earth: ["#a0a4b0", "#6a4020", "#4a4e58"],
  air: ["#f4f4f8", "#c8ccd8"],
  madness: ["#a355c9", "#7c2ea3", "#f4f4f8"],
  fatal_bonds: ["#f4f4f8", "#c00020", "#5a120c"],
};

export function createProjectileRenderer() {
  const bits: Bit[] = [];
  const lastPos = new Map<string, { x: number; y: number; kind: Kind }>();
  const carry = new Map<string, number>();
  let last = 0;

  const spawn = (b: Omit<Bit, "age">) => bits.push({ ...b, age: 0 });
  const r = (a: number, b: number) => a + Math.random() * (b - a);
  const pick = (xs: string[]) => xs[Math.floor(Math.random() * xs.length)];

  return function draw(ctx: CanvasRenderingContext2D, arrows: Arrow[], now: number) {
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    ctx.clearRect(0, 0, PROJ_W, PROJ_H);

    // Particles behind the projectiles.
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.age += dt;
      b.vy += b.g * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.age >= b.life) {
        bits.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = 1 - (b.age / b.life) ** 2;
      ctx.fillStyle = b.color;
      ctx.fillRect(Math.round(b.x), Math.round(b.y), 1, 1);
    }
    ctx.globalAlpha = 1;

    const seen = new Set<string>();
    for (const a of arrows) {
      const p = Math.min(1, Math.max(0, (now - a.startTime) / a.duration));
      const x = (a.startX + (a.endX - a.startX) * p) / PROJ_PX;
      const y = (a.startY + (a.endY - a.startY) * p) / PROJ_PX;
      const len = Math.hypot(a.endX - a.startX, a.endY - a.startY) || 1;
      const dx = (a.endX - a.startX) / len;
      const dy = (a.endY - a.startY) / len;
      const kind = kindOf(a);
      seen.add(a.id);
      lastPos.set(a.id, { x, y, kind });

      const pixels: [number, number, string][] = [];
      const along = (s: number, n: number): [number, number] => [Math.round(x + dx * s - dy * n), Math.round(y + dy * s + dx * n)];
      const grid = (rows: string[], colors: Record<string, string>) =>
        rows.forEach((row, j) =>
          [...row].forEach((ch, i) => {
            if (colors[ch]) pixels.push([Math.round(x) + i - 3, Math.round(y) + j - 3, colors[ch]]);
          }),
        );

      // Trail particles, emitted per arrow at a steady rate.
      const rate = kind === "air" ? 0 : kind === "fire" ? 40 : 18;
      let c = (carry.get(a.id) ?? 0) + rate * dt;
      while (c >= 1) {
        c--;
        if (kind === "fire") spawn({ x: x - dx * 3, y: y - dy * 3, vx: -dx * 10 + r(-4, 4), vy: -dy * 10 - r(4, 10), g: 0, life: r(0.2, 0.4), color: pick(["#ffcc00", "#ff8a1a", "#d83a1a"]) });
        else if (kind === "ice") spawn({ x: x - dx * 3 + r(-1, 1), y: y - dy * 3 + r(-1, 1), vx: r(-3, 3), vy: r(2, 6), g: 0, life: r(0.3, 0.5), color: pick(["#f4f4f8", "#bfe0ff"]) });
        else if (kind === "earth") spawn({ x: x + r(-1, 1), y: y + 2, vx: -dx * 6 + r(-3, 3), vy: r(-4, 0), g: 60, life: r(0.3, 0.5), color: pick(["#6a4020", "#8a6030", "#4a4e58"]) });
        else if (kind === "madness") spawn({ x: x - dx * 2 + r(-1, 1), y: y - dy * 2 + r(-1, 1), vx: r(-4, 4), vy: r(-4, 4), g: 0, life: r(0.3, 0.5), color: pick(["#a355c9", "#7c2ea3", "#f4f4f8"]) });
        else if (kind === "fatal_bonds") spawn({ x: x - dx * 3 + r(-1, 1), y: y - dy * 3 + r(-1, 1), vx: -dx * 6, vy: r(-6, -2), g: 0, life: r(0.3, 0.6), color: pick(["#5a120c", "#c00020"]) });
      }
      carry.set(a.id, c);

      if (kind === "fire") {
        // Tapering flame tail: three pixels wide at the ball, flickering to a point.
        FIRE_TAIL.forEach((col, k) => {
          const wob = Math.sin(now / 40 + k) * (k / 5);
          const w = k < 2 ? 1 : k < 4 ? 0.5 : 0;
          for (let n = -w; n <= w; n += 0.5) pixels.push([...along(-3.5 - k * 1.3, wob + n), col]);
        });
        for (let j = -3; j <= 3; j++) {
          for (let i = -3; i <= 3; i++) {
            const d = Math.hypot(i, j);
            if (d > 3.3) continue;
            pixels.push([Math.round(x) + i, Math.round(y) + j, d < 1.3 ? "#ffe680" : d < 2.3 ? "#ffcc00" : i + j > 0 ? "#d83a1a" : "#ff8a1a"]);
          }
        }
      } else if (kind === "ice") {
        for (const [s, n, col] of ICE_SHARD) pixels.push([...along(s, n), col]);
      } else if (kind === "air") {
        for (const [s, n, col] of AIR_BLADE) pixels.push([...along(s, n), col]);
        // The tips' streaks braid behind the blade, twisting so they keep swapping sides.
        ctx.fillStyle = "#f4f4f8";
        for (let k = 1; k <= 16; k++) {
          const swing = 4 * Math.cos(k * 0.3 - now / 60);
          ctx.globalAlpha = 0.8 * (1 - k / 17);
          for (const n of [swing, -swing]) {
            const [sx, sy] = along(-1 - k, n);
            ctx.fillRect(sx, sy, 1, 1);
          }
        }
        ctx.globalAlpha = 1;
      } else if (kind === "earth") {
        // Tumbles a quarter turn every 70ms.
        const q = Math.floor(now / 70) % 4;
        const rot = (i: number, j: number): [number, number] =>
          q === 0 ? [i, j] : q === 1 ? [6 - j, i] : q === 2 ? [6 - i, 6 - j] : [j, 6 - i];
        ROCK_MASK.forEach((row, j) =>
          [...row].forEach((ch, i) => {
            if (ch !== "X") return;
            const [ri, rj] = rot(i, j);
            const lit = ri + rj;
            pixels.push([Math.round(x) + ri - 3, Math.round(y) + rj - 3, lit < 4 ? "#c8ccd8" : lit < 8 ? "#a0a4b0" : "#4a4e58"]);
          }),
        );
      } else if (kind === "madness") {
        pixels.push(...madnessOrbPixels(Math.round(x), Math.round(y), 3.2, now));
      } else {
        grid(SKULL, { W: "#f4f4f8", g: "#c8ccd8", E: "#c00020" });
      }

      drawOutlined(ctx, pixels, kind === "ice" ? "#22306a" : kind === "air" ? "#5a6878" : OUTLINE);
    }

    // Arrows that vanished since last frame have hit: burst where they were.
    for (const [id, pos] of lastPos) {
      if (seen.has(id)) continue;
      lastPos.delete(id);
      carry.delete(id);
      for (let i = 0; i < 7; i++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = r(15, 35);
        spawn({ x: pos.x, y: pos.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, g: pos.kind === "earth" ? 80 : 0, life: r(0.15, 0.3), color: pick(BURST[pos.kind]) });
      }
    }
  };
}
