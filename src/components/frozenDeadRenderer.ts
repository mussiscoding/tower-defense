import type { ThrallData } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { SKILL_BASE_VALUES } from "../data/allSkills";
import { ENEMY_SPRITES, type EnemySpriteKey } from "../data/enemySprites";
import { enemySpriteSize, spriteKeyFor } from "../utils/enemySpriteKey";

// Frozen Dead thralls on one field-sized canvas (1:1 with the screen): each is
// its own enemy's walk cycle recoloured into ice by brightness and turned to
// face the forest. It grows up out of its corpse in a puff of frost, sparkles
// as it walks, lunges into each punch with an ice flash, and breaks into
// falling chunks when its time is up. Effects use 2px art pixels.
export const THRALL_W = GAME_DIMENSIONS.WIDTH;
export const THRALL_H = GAME_DIMENSIONS.HEIGHT;

const TILE = 100;
const FRAME_MS = 130;
const LUNGE_MS = 220;
const RAMP = ["#22306a", "#4a78c0", "#6fa8e8", "#bfe0ff", "#f4f4f8"];
const FROST = ["#ffffff", "#dceaf8", "#bfe0ff"];
const SHARD = ["#f4f4f8", "#bfe0ff", "#6fa8e8"];

const rnd = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0) / 4294967296;
};
const dot = (ctx: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, w * 2, h * 2);
};

// Each sprite sheet recoloured into ice once, the first time it's needed after loading.
const images = new Map<EnemySpriteKey, HTMLImageElement>();
const iced = new Map<EnemySpriteKey, HTMLCanvasElement>();
const icedSheet = (key: EnemySpriteKey): HTMLCanvasElement | undefined => {
  const done = iced.get(key);
  if (done) return done;
  let img = images.get(key);
  if (!img) {
    img = new Image();
    img.src = ENEMY_SPRITES[key].src;
    images.set(key, img);
  }
  if (!img.complete || img.naturalWidth === 0) return undefined;
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const cctx = c.getContext("2d")!;
  cctx.drawImage(img, 0, 0);
  const data = cctx.getImageData(0, 0, c.width, c.height);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const l = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255;
    const hex = RAMP[Math.min(RAMP.length - 1, Math.floor(Math.pow(l, 0.7) * RAMP.length))];
    d[i] = parseInt(hex.slice(1, 3), 16);
    d[i + 1] = parseInt(hex.slice(3, 5), 16);
    d[i + 2] = parseInt(hex.slice(5, 7), 16);
  }
  cctx.putImageData(data, 0, 0);
  iced.set(key, c);
  return c;
};

export function drawFrozenDead(ctx: CanvasRenderingContext2D, thralls: ThrallData[], now: number) {
  ctx.clearRect(0, 0, THRALL_W, THRALL_H);
  ctx.imageSmoothingEnabled = false;
  const riseMs = SKILL_BASE_VALUES.ICE_FROZEN_DEAD_RISE_MS;
  const crumbleMs = SKILL_BASE_VALUES.ICE_FROZEN_DEAD_CRUMBLE_MS;

  for (const t of thralls) {
    const key = spriteKeyFor(t.enemyType, t.guardianMilestone);
    const sheet = icedSheet(key);
    const { srcRect, frameCount, displayHeight } = ENEMY_SPRITES[key];
    const [rx, ry, rw, rh] = srcRect;
    const { scale: typeScale } = enemySpriteSize(t.enemyType, t.guardianMilestone);
    const h = displayHeight * typeScale;
    const w = (rw / rh) * h;
    const cx = t.x + 10;
    const feet = t.y + 15 + h / 2;
    const seed = hash(t.id);
    const age = now - t.startTime;
    const crumble = Math.max(0, 1 - (t.until - now) / crumbleMs);

    // Lunge: a quick step into each punch and back.
    const since = now - t.lastPunch;
    const lunge = since < LUNGE_MS ? (since < 70 ? since / 70 : 1 - (since - 70) / (LUNGE_MS - 70)) * 6 : 0;

    // Frost on the ground under it.
    ctx.globalAlpha = 0.5 * (1 - crumble);
    for (let k = -3; k <= 3; k++) dot(ctx, cx + k * 4, feet, FROST[Math.abs(k) % 3], 2, 1);
    ctx.globalAlpha = 1;

    if (sheet && crumble < 0.6) {
      const rise = Math.min(1, age / riseMs);
      const shown = Math.max(1, Math.ceil(rh * rise)); // rows out of the ground so far
      const frame = t.targetId ? 0 : Math.floor((now + seed * 1000) / FRAME_MS) % frameCount;
      ctx.globalAlpha = 0.92 * (1 - crumble / 0.6);
      ctx.drawImage(
        sheet,
        frame * TILE + rx, ry, rw, shown,
        Math.round(cx - w / 2 + lunge), Math.round(feet - (shown / rh) * h), Math.round(w), Math.round((shown / rh) * h),
      );
      ctx.globalAlpha = 1;
    }

    // Rising: a puff of frost bursting up out of the corpse.
    if (age < riseMs + 250) {
      const p = age / (riseMs + 250);
      for (let k = 0; k < 14; k++) {
        const a = Math.PI * (1.05 + rnd(k, seed) * 0.9);
        const d = 6 + p * (12 + rnd(k, 1) * 16);
        ctx.globalAlpha = 1 - p;
        dot(ctx, cx + Math.cos(a) * d, feet + Math.sin(a) * d * 0.9, FROST[k % 3], k % 4 ? 1 : 2, 1);
      }
      ctx.globalAlpha = 1;
    }

    // Walking: a sparkle now and then, drifting up off it.
    if (crumble === 0 && age > riseMs) {
      for (let k = 0; k < 3; k++) {
        const q = ((now / 700 + k / 3 + seed) % 1);
        ctx.globalAlpha = 1 - q;
        dot(ctx, cx + (rnd(k, Math.floor(now / 700 + k / 3 + seed)) - 0.5) * w, feet - h * (0.2 + q * 0.9), FROST[0]);
      }
      ctx.globalAlpha = 1;
    }

    // Punch: an ice star where the fist lands, and shards flying off.
    if (since < 260 && t.lastPunch > 0) {
      const p = since / 260;
      const fx = cx + w / 2 + 6;
      const fy = feet - h * 0.55;
      if (since < 100) {
        const arm = Math.round(6 * (1 - since / 200));
        for (let i = -arm; i <= arm; i++) {
          const c = Math.abs(i) < arm * 0.5 ? "#ffffff" : "#bfe0ff";
          dot(ctx, fx + i * 2, fy, c);
          dot(ctx, fx, fy + i * 2, c);
        }
      }
      for (let k = 0; k < 7; k++) {
        const a = -Math.PI / 2 + (rnd(k, t.lastPunch) - 0.3) * 2.2;
        const d = 4 + p * (12 + rnd(t.lastPunch, k) * 12);
        ctx.globalAlpha = 1 - p * p;
        dot(ctx, fx + Math.cos(a) * d + p * 6, fy + Math.sin(a) * d + p * p * 24, SHARD[k % 3]);
      }
      ctx.globalAlpha = 1;
    }

    // Crumbling: chunks of ice bursting off and falling to the ground.
    if (crumble > 0) {
      for (let k = 0; k < 18; k++) {
        const vx = (rnd(k, seed) - 0.5) * 40;
        const y0 = feet - h * (0.15 + rnd(k, 4) * 0.8);
        const y = Math.min(feet, y0 - 14 * crumble + 70 * crumble * crumble);
        ctx.globalAlpha = Math.min(1, (1 - crumble) * 2.5);
        dot(ctx, cx + (rnd(k, 3) - 0.5) * w * 0.8 + vx * crumble, y, SHARD[k % 3], k % 3 ? 1 : 2, k % 3 ? 1 : 2);
      }
      ctx.globalAlpha = 1;
    }
  }
}
