import { GAME_DIMENSIONS } from "../constants/gameDimensions";

// The battlefield's backdrop, painted once: a meadow with a dirt path,
// tufts, flowers and pebbles, and the mages' ruined castle wall down the left.
// The treeline beyond the field's right edge, where enemies come from, is
// painted on its own canvas (it sits under the shop drawer).
// 2 screen px per art pixel; seeded, so it's the same every load.
export const FIELD_PX = 2;
export const FIELD_W = GAME_DIMENSIONS.WIDTH / FIELD_PX;
export const FIELD_H = GAME_DIMENSIONS.HEIGHT / FIELD_PX;
const CASTLE = Math.round(GAME_DIMENSIONS.CASTLE_WIDTH / FIELD_PX);

const GRASS = ["#4a6e3a", "#446836", "#50753e"];
const BLADES = ["#6a9a40", "#9ac060", "#33502a"];
const FLOWERS = ["#ffe680", "#ff9ac0", "#f4f4f8"];
const PATH = ["#7a5a34", "#8a6a40"];
const STONE = { light: "#a8a898", mid: "#848474", dark: "#5e5e52", mortar: "#3e3e36", floor: "#6e6e60", floorLine: "#56564a" };
const MOSS = ["#5a8a3a", "#7cb050"];

const seeded = (seed: number) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) % 10000) / 10000;
};

function rect(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function bricks(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number) {
  for (let y = y0; y < y0 + h; y += 5) {
    const off = ((y - y0) / 5) % 2 ? 4 : 0;
    for (let x = x0 - off; x < x0 + w; x += 8) {
      const bx = Math.max(x0, x);
      const bw = Math.min(x + 8, x0 + w) - bx;
      if (bw <= 0) continue;
      const bh = Math.min(5, y0 + h - y);
      rect(ctx, bx, y, STONE.mid, bw, bh);
      rect(ctx, bx, y, STONE.light, bw - 1, 1);
      if (bh === 5) rect(ctx, bx, y + 4, STONE.mortar, bw, 1);
      rect(ctx, bx + bw - 1, y, STONE.mortar, 1, bh);
      if (bh > 2) rect(ctx, bx + bw - 2, y + 1, STONE.dark, 1, bh - 2);
    }
  }
}

const pathY = (x: number) => 150 + Math.sin(x / 40) * 22 + Math.sin(x / 13) * 4;

function paintMeadow(ctx: CanvasRenderingContext2D, width = FIELD_W, offsetX = 0, seed = 7) {
  const r = seeded(seed);
  rect(ctx, 0, 0, GRASS[0], width, FIELD_H);
  // Soft patches of lighter and darker grass.
  for (let i = 0; i < 70 * (width / FIELD_W); i++) {
    const cx = r() * width;
    const cy = r() * FIELD_H;
    const rad = 6 + r() * 16;
    for (let y = -rad; y <= rad; y++) {
      const w = Math.sqrt(Math.max(0, rad * rad - y * y)) * (0.8 + r() * 0.3);
      rect(ctx, cx - w, cy + y * 0.6, GRASS[1 + (i % 2)], w * 2, 1);
    }
  }
  // A worn dirt path winding across the field.
  for (let x = offsetX ? 0 : CASTLE; x < width; x++) {
    const y = pathY(x + offsetX);
    for (let k = -7; k <= 7; k++) if (r() > Math.abs(k) / 9) rect(ctx, x, y + k, k % 3 === 0 ? PATH[0] : PATH[1]);
  }
  // Grass tufts: little V's of blades.
  for (let i = 0; i < 520 * (width / FIELD_W); i++) {
    const x = r() * width;
    const y = r() * FIELD_H;
    const c = BLADES[Math.floor(r() * 3)];
    rect(ctx, x, y, c);
    rect(ctx, x - 1, y - 1, c);
    rect(ctx, x + 1, y - 1, c);
    if (r() > 0.6) rect(ctx, x, y - 2, BLADES[1]);
  }
  // Flowers and pebbles.
  for (let i = 0; i < 90 * (width / FIELD_W); i++) {
    const x = r() * width;
    const y = r() * FIELD_H;
    if (r() > 0.4) {
      const c = FLOWERS[Math.floor(r() * 3)];
      rect(ctx, x, y - 1, c);
      rect(ctx, x - 1, y, c);
      rect(ctx, x + 1, y, c);
      rect(ctx, x, y + 1, c);
      rect(ctx, x, y, "#ffe680");
    } else {
      rect(ctx, x, y, "#a0a4b0", 2, 1);
      rect(ctx, x, y + 1, "#4a4e58", 2, 1);
    }
  }
}

function paintWall(ctx: CanvasRenderingContext2D) {
  const r = seeded(3);
  // The wall-walk the mages stand on.
  rect(ctx, 0, 0, STONE.floor, CASTLE - 8, FIELD_H);
  for (let y = 0; y < FIELD_H; y += 8) rect(ctx, 0, y, STONE.floorLine, CASTLE - 8, 1);
  for (let y = 0; y < FIELD_H; y += 8) for (let x = (y / 8) % 2 ? 0 : 6; x < CASTLE - 8; x += 12) rect(ctx, x, y, STONE.floorLine, 1, 8);
  // The curtain wall, crenellated towards the field, casting a little shadow.
  bricks(ctx, CASTLE - 8, 0, 6, FIELD_H);
  for (let y = 2; y < FIELD_H; y += 12) {
    bricks(ctx, CASTLE - 2, y, 4, 7);
    rect(ctx, CASTLE + 2, y + 1, "rgba(0,0,0,0.25)", 2, 7);
  }
  rect(ctx, CASTLE - 2, 0, "rgba(0,0,0,0.18)", 6, FIELD_H);
  // Short corner towers at each end, clear of the mages.
  const TOWER = 12;
  for (const ty of [0, FIELD_H - TOWER]) {
    bricks(ctx, 0, ty, CASTLE + 6, TOWER);
    for (let x = 1; x < CASTLE + 6; x += 6) rect(ctx, x, ty + (ty ? 0 : TOWER - 3), STONE.dark, 4, 3);
  }
  // Moss creeping over the wall, and stones fallen at its foot.
  for (let i = 0; i < 260; i++) {
    if (r() > 0.45) rect(ctx, CASTLE - 10 + r() * 14, r() * FIELD_H, MOSS[r() > 0.5 ? 1 : 0]);
  }
  for (let i = 0; i < 14; i++) {
    const y = r() * FIELD_H;
    const x = CASTLE + 4 + r() * 12;
    rect(ctx, x, y, STONE.mid, 3, 2);
    rect(ctx, x, y + 2, STONE.mortar, 3, 1);
  }
}

export function paintField(ctx: CanvasRenderingContext2D) {
  paintMeadow(ctx);
  paintWall(ctx);
}

// ── Treeline ──────────────────────────────────────────────────────────────
const CANOPY = ["#2a4a1a", "#3e6a28", "#5a8a3a", "#7cb050"];
const TRUNK = ["#3a2010", "#5a3418"];

export interface Tree {
  x: number;
  y: number;
  rad: number;
  seed: number;
}

/** A round canopy lit from the upper left, with a trunk below and a shadow. */
function tree(ctx: CanvasRenderingContext2D, t: Tree) {
  const { x: cx, y: cy, rad } = t;
  rect(ctx, cx - rad * 0.4, cy + rad * 0.9, "rgba(0,0,0,0.25)", rad * 1.6, 3);
  rect(ctx, cx - 1, cy + rad * 0.5, TRUNK[0], 3, rad * 0.6);
  rect(ctx, cx - 1, cy + rad * 0.5, TRUNK[1], 1, rad * 0.6);
  drawCanopy(ctx, t, 0);
}

/** Just the leaves, shifted `dx` art px: redrawn by the treeline animation to rustle a tree. */
export function drawCanopy(ctx: CanvasRenderingContext2D, t: Tree, dx0: number) {
  const { x: cx, y: cy, rad } = t;
  const r = seeded(t.seed);
  for (let dy = -rad; dy <= rad; dy++) {
    for (let dx = -rad; dx <= rad; dx++) {
      const d = Math.hypot(dx, dy * 1.1);
      if (d > rad - r() * 1.5) continue;
      const lit = (-dx - dy) / rad + (r() - 0.5) * 0.5;
      const c = d > rad - 1.2 ? CANOPY[0] : lit > 0.6 ? CANOPY[3] : lit > -0.1 ? CANOPY[2] : CANOPY[1];
      rect(ctx, cx + dx + dx0, cy + dy, c);
    }
  }
}

/**
 * The forest edge, painted on a `width` x FIELD_H art-pixel canvas whose first
 * `edge` columns overlap the field (left transparent). It's drawn above the
 * field, so an unbroken line of trees hides where the field clips enemies.
 */
export function paintTreeline(ctx: CanvasRenderingContext2D, width: number, edge: number): Tree[] {
  const r = seeded(11);
  ctx.save();
  ctx.translate(edge, 0);
  paintMeadow(ctx, width - edge, FIELD_W, 19);
  ctx.restore();
  // Shade deepening into the wood.
  for (let x = edge; x < width; x++) {
    const depth = Math.min(1, Math.max(0, (x - edge - 4) / 60));
    if (depth > 0) rect(ctx, x, 0, `rgba(10, 25, 10, ${0.45 * depth})`, 1, FIELD_H);
  }
  // Trees, painted top to bottom so lower ones overlap those behind. The first
  // column hugs the field's edge; the path runs under it into a clearing.
  const trees: Tree[] = [];
  for (let y = -6; y < FIELD_H + 10; y += 6) {
    for (let x = edge - 2 + r() * 6; x < width + 10; x += 12 + r() * 6) {
      if (Math.abs(y - pathY(x - edge + FIELD_W)) < 12 && x > edge + 14 && x < width * 0.75) continue;
      trees.push({ x: Math.round(x), y: Math.round(y + (r() - 0.5) * 3), rad: 8 + r() * 3, seed: 1 + trees.length * 7919 });
    }
  }
  trees.sort((a, b) => a.y - b.y);
  for (const t of trees) tree(ctx, t);
  // A few lone bushes out in front of the wood.
  for (let i = 0; i < 6; i++) tree(ctx, { x: edge - 10 - r() * 10, y: r() * FIELD_H, rad: 3 + r() * 2, seed: 5 + i * 131 });
  return trees;
}
