import type { CastleRebuild } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { GAME_TIMING } from "../constants/gameTiming";
import { rebuildProgress } from "../utils/castleRebuild";

// The castle falling and being rebuilt with gold, at 2 screen px per art pixel.
// Two layers: the wall (under the mages): it crumbles segment by segment into
// rubble, chunks tumbling off it, then is rebuilt from the top down behind a
// front of fresh mortar. And the coins (over everything): a stream pours from
// the gold pouch in the header to that front as it runs down the wall.
// Stateless: everything comes from the time.
export const REBUILD_PX = 2;
export const REBUILD_W = GAME_DIMENSIONS.WIDTH / REBUILD_PX;
export const REBUILD_H = GAME_DIMENSIONS.HEIGHT / REBUILD_PX;

const { CASTLE_CRUMBLE_MS: CRUMBLE_MS, CASTLE_REBUILD_MS: REBUILD_MS } = GAME_TIMING;
const CASTLE = Math.round(GAME_DIMENSIONS.CASTLE_WIDTH / REBUILD_PX);
const WALL_X0 = 0; // the whole castle: wall-walk, curtain wall, crenellations and towers (fieldRenderer's paintWall)
const WALL_X1 = CASTLE + 6;
const SEG = 6; // art px per crumbling segment
const SEGS = Math.ceil(REBUILD_H / SEG);
const POUCH = { x: 110 / REBUILD_PX, y: 26 / REBUILD_PX }; // the gold icon in the header
const COIN_FLIGHT_MS = 450;
const COIN_GAP_MS = 25;

const STONE = ["#a8a898", "#848474", "#5e5e52"];
const MORTAR = "#3e3e36";
const GROUND = ["#4a3e2e", "#5a4a36"];
const DUST = ["#b8a890", "#8a7a60"];
const GOLD = { light: "#ffe680", main: "#ffcc00", dark: "#c98f1a", outline: "#5a3a10" };
export const COIN_COLOURS: Record<string, string> = { O: GOLD.outline, L: GOLD.light, M: GOLD.main, D: GOLD.dark };
// A round gold coin, 8 art px across, mostly showing its face and flicking
// edge-on now and then as it spins. O outline, L/M/D light, main, dark.
const COIN_FACE = [
  "..OOOO..",
  ".OLLMMO.",
  "OLLMMMDO",
  "OLMMMMDO",
  "OMMMMMDO",
  "OMMMMDDO",
  ".OMDDDO.",
  "..OOOO..",
];
const COIN_TURN = [
  "..OO..",
  ".OLMO.",
  "OLMMDO",
  "OMMMDO",
  "OMMMDO",
  "OMMDDO",
  ".OMDO.",
  "..OO..",
];
const COIN_EDGE = [".O.", "OMO", "OMO", "ODO", "ODO", "OMO", "OMO", ".O."];
export const COIN_FRAMES = [COIN_FACE, COIN_FACE, COIN_FACE, COIN_FACE, COIN_TURN, COIN_EDGE, COIN_TURN];

const rnd = (a: number, b: number) => {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const px = (ctx: CanvasRenderingContext2D, x: number, y: number, c: string, w = 1, h = 1) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

/** A segment of the wall lying in ruins: bare ground with a heap of broken stone. */
function rubble(ctx: CanvasRenderingContext2D, i: number) {
  const y = i * SEG;
  px(ctx, WALL_X0, y, GROUND[i % 2], WALL_X1 - WALL_X0, SEG);
  for (let k = 0; k < 16; k++) {
    const sx = WALL_X0 + rnd(i, k) * (WALL_X1 - WALL_X0 - 4);
    const sy = y + rnd(k, i + 7) * (SEG - 2);
    const w = 2 + Math.floor(rnd(k, i + 3) * 3);
    px(ctx, sx, sy, STONE[k % 3], w, 2);
    px(ctx, sx, sy + 2, MORTAR, w, 1);
  }
}

/** The wall: crumbling, lying in rubble, then rebuilt top-down. Under the mages. */
export function drawCastleWall(ctx: CanvasRenderingContext2D, r: CastleRebuild, now: number) {
  ctx.clearRect(0, 0, REBUILD_W, REBUILD_H);
  const t = now - r.start;
  if (t < 0) return;

  if (t < CRUMBLE_MS) {
    const p = t / CRUMBLE_MS;
    for (let i = 0; i < SEGS; i++) {
      const s = Math.max(0, Math.min(1, (p - rnd(i, 1) * 0.5) / 0.5)); // each segment goes in its own moment
      if (s <= 0) continue;
      rubble(ctx, i);
      if (s >= 1) continue;
      // Chunks that were there, tumbling out towards the field, and a puff of dust.
      ctx.globalAlpha = 1 - s * s;
      for (let c = 0; c < 2; c++) {
        const cy = i * SEG + 30 * s * s - 6 * s * (1 - s) * (c + 1);
        const cx = CASTLE - 10 + c * 6 + (8 + rnd(i, c + 2) * 22) * s;
        px(ctx, cx - 1, cy - 1, MORTAR, 8, 6);
        px(ctx, cx, cy, STONE[(i + c) % 2], 6, 4);
        px(ctx, cx, cy, STONE[0], 6, 1);
      }
      for (let k = 0; k < 8; k++) {
        const a = rnd(i, k + 5) * Math.PI * 2;
        const d = 4 + 16 * s * rnd(k, i + 2);
        px(ctx, CASTLE - 4 + Math.cos(a) * d * 1.4, i * SEG + 3 + Math.sin(a) * d * 0.6, DUST[k % 2], 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    return;
  }

  const q = rebuildProgress(r, now);
  if (q >= 1) return;
  const front = q * REBUILD_H;
  for (let i = Math.floor(front / SEG); i < SEGS; i++) rubble(ctx, i);
  // Fresh stone glowing gold at the front as the coins lay it.
  const fy = Math.floor(front / SEG) * SEG;
  for (let x = WALL_X0; x < WALL_X1; x++) {
    px(ctx, x, fy - 1, rnd(x, Math.floor(now / 80)) > 0.5 ? GOLD.light : GOLD.main);
    ctx.globalAlpha = 0.45;
    px(ctx, x, fy - 4, GOLD.main, 1, 3);
    ctx.globalAlpha = 1;
  }
}

/** The coins: a stream from the gold pouch to the front of the rebuild. Over everything. */
export function drawRebuildCoins(ctx: CanvasRenderingContext2D, r: CastleRebuild, now: number) {
  ctx.clearRect(0, 0, REBUILD_W, REBUILD_H);
  const begin = r.start + CRUMBLE_MS - COIN_FLIGHT_MS; // the first coin lands as the rebuild starts
  const coins = Math.floor((REBUILD_MS + COIN_FLIGHT_MS * 0.5) / COIN_GAP_MS);
  for (let k = 0; k < coins; k++) {
    const launch = begin + k * COIN_GAP_MS;
    const f = (now - launch) / COIN_FLIGHT_MS;
    if (f < 0 || f > 1) continue;
    // It lands on the front where it will be when this coin gets there.
    const land = Math.max(0, Math.min(1, (launch + COIN_FLIGHT_MS - r.start - CRUMBLE_MS) / REBUILD_MS));
    const tx = WALL_X0 + 2 + rnd(k, 1) * (WALL_X1 - WALL_X0 - 6);
    const ty = land * REBUILD_H;
    const e = f * f * (3 - 2 * f);
    const x = POUCH.x + (tx - POUCH.x) * e;
    const y = POUCH.y + (ty - POUCH.y) * e - Math.sin(f * Math.PI) * (12 + rnd(k, 2) * 10);
    // Spinning: round face, narrower, edge-on, narrower.
    const frame = COIN_FRAMES[(Math.floor(now / 70) + k) % COIN_FRAMES.length];
    const ox = Math.round(x - frame[0].length / 2);
    const oy = Math.round(y - frame.length / 2);
    frame.forEach((row, j) =>
      [...row].forEach((ch, i) => {
        if (ch !== ".") px(ctx, ox + i, oy + j, COIN_COLOURS[ch]);
      }),
    );
  }
}
