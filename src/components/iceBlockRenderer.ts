// Pixel-art ice block over a frozen enemy: a translucent cube that's there the
// instant they freeze, glints, and melts away top-down at the end. 2 screen px
// per art pixel. The static block is painted once and shared by every frozen enemy.
export const ICE_PX = 2;
export const ICE_W = 19; // art px, including a pixel of room each side
export const ICE_H = 22;
// An isometric cube: a 2:1 diamond on top, two faces below.
const CW = 17;
const CX = 8; // centre column: top and front vertices
const TOP = 8; // rows in the top diamond (vertex to vertex)
const SIDE = 11; // height of the vertical edges
const CH = TOP + SIDE + 1;
const OX = 1;
const OY = 1;

const MELT_MS = 120;
// Glint rhythm, matching the original two-frame ice block: a 300ms sweep, then 800ms rest.
const GLINT_MS = 300;
const GLINT_CYCLE = 1100;

type Face = "top" | "left" | "right";
let staticBlock: HTMLCanvasElement | null = null;
const faceAt = new Map<string, Face>(); // which face each inner pixel belongs to

function cubeFace(x: number, y: number): Face | null {
  const dx = Math.abs(x - CX);
  if (y <= TOP && dx <= 2 * Math.min(y, TOP - y)) return "top";
  // Below the top face's lower edges and above the bottom edges of the two faces.
  const upper = TOP / 2 + (CX - dx) / 2;
  if (y > upper && y <= upper + SIDE && dx <= CX) return x < CX ? "left" : x > CX ? "right" : "left";
  return null;
}

function paintBlock(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = ICE_W;
  c.height = ICE_H;
  const ctx = c.getContext("2d")!;
  const px = (x: number, y: number, color: string, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(OX + x, OY + y, 1, 1);
  };
  const inCube = (x: number, y: number) => x >= 0 && x < CW && y >= 0 && y < CH && cubeFace(x, y) !== null;

  for (let y = 0; y < CH; y++) {
    for (let x = 0; x < CW; x++) {
      const face = cubeFace(x, y);
      if (!face) continue;
      const silhouette = !inCube(x - 1, y) || !inCube(x + 1, y) || !inCube(x, y - 1) || !inCube(x, y + 1);
      // Where the top face meets the sides, and the front vertical edge.
      const below = cubeFace(x, y + 1);
      const ridge = (face === "top" && below && below !== "top") || (face !== "top" && x === CX);
      if (silhouette) px(x, y, "#4a6ad0", 0.95);
      else if (ridge) px(x, y, "#f4f4f8", 0.85);
      else if (face === "top") {
        px(x, y, "#bfe0ff", 0.75);
        faceAt.set(`${x},${y}`, face);
      } else if (face === "left") {
        px(x, y, "#bfe0ff", 0.42);
        faceAt.set(`${x},${y}`, face);
      } else {
        px(x, y, "#6fa8e8", 0.45);
        faceAt.set(`${x},${y}`, face);
      }
    }
  }
  // A highlight on the top face's far corner, and frost at the bottom corners.
  for (const [x, y] of [[10, 2], [11, 3], [12, 3]]) px(x, y, "#ffffff", 0.9);
  for (const [x, y] of [[1, 14], [1, 13], [2, 15], [15, 14], [15, 13], [14, 15]]) px(x, y, "#ffffff", 0.85);
  ctx.globalAlpha = 1;
  return c;
}

export function drawIceBlock(ctx: CanvasRenderingContext2D, now: number, frozenAt: number, freezeUntil: number) {
  staticBlock ??= paintBlock();
  ctx.clearRect(0, 0, ICE_W, ICE_H);
  const sinceFreeze = now - frozenAt;
  const left = freezeUntil - now;
  if (left <= 0) return;

  // Melts away from the top down in its last moments.
  const rows = left < MELT_MS ? Math.ceil(ICE_H * (left / MELT_MS)) : ICE_H;
  ctx.drawImage(staticBlock, 0, ICE_H - rows, ICE_W, rows, 0, ICE_H - rows, ICE_W, rows);

  // A glint sweeping diagonally across the cube's faces.
  const phase = sinceFreeze % GLINT_CYCLE;
  if (rows === ICE_H && phase < GLINT_MS) {
    const d = -8 + (phase / GLINT_MS) * (CW + CH);
    ctx.fillStyle = "#ffffff";
    for (let y = 0; y < CH; y++) {
      for (const w of [0, 1]) {
        const x = Math.round(d - y * 0.6) + w;
        if (faceAt.has(`${x},${y}`)) {
          ctx.globalAlpha = w ? 0.45 : 0.8;
          ctx.fillRect(OX + x, OY + y, 1, 1);
        }
      }
    }
  }
  ctx.globalAlpha = 1;
}
