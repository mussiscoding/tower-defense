import type { Enemy } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { spriteKeyFor } from "../utils/enemySpriteKey";
import { drawOutlined } from "./projectileRenderer";

// Enemies rolled up in a Snowball, drawn over the ball on one field canvas (2
// screen px per art pixel). Each is stuck in at a point on the ball's sphere
// (`carried.angle` round it, `carried.z` towards the viewer) that turns with the
// roll, the same turn as snowballRenderer's clumps. What pokes out runs along
// the sphere's normal there: legs on the rim stick out sideways, legs on the
// face point at you (foreshortened, boot soles showing), and legs round the back
// only show where they pass the ball's edge. Slimes bulge out as a blob with
// eyes, bats as a flapping wing. Stateless: kicks come from the time and the id.
export const CARGO_PX = 2;
export const CARGO_W = GAME_DIMENSIONS.WIDTH / CARGO_PX;
export const CARGO_H = GAME_DIMENSIONS.HEIGHT / CARGO_PX;

type Px = [number, number, string][];
interface Legs { leg: string; shade: string; boot: string; sole: string }

const CLOTH: Legs = { leg: "#8a6030", shade: "#6a4020", boot: "#3a2010", sole: "#b89060" };
const BONE: Legs = { leg: "#e8e0c8", shade: "#b8ae94", boot: "#b8ae94", sole: "#f4f0e0" };
const ORC: Legs = { leg: "#6a9a3a", shade: "#4a7028", boot: "#3a2010", sole: "#a07840" };
const STEEL: Legs = { leg: "#c8ccd8", shade: "#8a8e9a", boot: "#5a5e6a", sole: "#c8ccd8" };
const ROBE: Legs = { leg: "#4d1868", shade: "#2a0e3a", boot: "#2a1a1a", sole: "#8a7a6a" };
const FUR: Legs = { leg: "#6a5040", shade: "#4a3428", boot: "#4a3428", sole: "#d89090" }; // paw pads
const LEGS: Record<string, Legs> = {
  skeleton: BONE, skeleton_archer: BONE, skeleton_armored: STEEL,
  orc: ORC, orc_elite: ORC, mounted_orc: ORC, orc_armored: STEEL,
  knight: STEEL, knight_templar: STEEL, mounted_human: STEEL,
  priest: ROBE, wizard: ROBE, necromancer: ROBE,
  werewolf: FUR, werebear: FUR,
};
const SNOW = ["#ffffff", "#dceaf8"];
const SHADOW = "#bfe0ff"; // cast on the ball by what's on its face
// A boot sole seen from below, toe up: rounded toe, tread, a gap, the heel. b = boot, s = sole.
const SOLE: [number, number, "b" | "s"][] = [
  [0, -3, "b"],
  [-1, -2, "b"], [0, -2, "s"], [1, -2, "b"],
  [-1, -1, "b"], [0, -1, "s"], [1, -1, "b"],
  [-1, 0, "b"], [0, 0, "b"], [1, 0, "b"],
  [-1, 1, "b"], [0, 1, "s"], [1, 1, "b"],
  [0, 2, "b"],
];
const SLIME = { body: "#7cb050", shade: "#5a8a3a", light: "#b8d878", eye: "#1a1010" };
const BAT = { membrane: "#7a6a8a", wing: "#4a3a5a", bone: "#2a1a3a" };

const hashId = (id: string) => {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return (h >>> 0) / 4294967296;
};

export function drawSnowballCargo(ctx: CanvasRenderingContext2D, enemies: Enemy[], now: number) {
  ctx.clearRect(0, 0, CARGO_W, CARGO_H);
  // Back to front, so nearer legs overlap further ones.
  const carried = enemies.filter((e) => e.carried && e.health > 0).sort((a, b) => a.carried!.z - b.carried!.z);
  for (const e of carried) drawOne(ctx, e, now);
}

function drawOne(ctx: CanvasRenderingContext2D, e: Enemy, now: number) {
  const { angle, z, radius } = e.carried!;
  const cx = (e.x + 10) / CARGO_PX;
  const cy = (e.y + 15) / CARGO_PX;
  const r = Math.max(3, radius / CARGO_PX);
  const a = angle + (cx - GAME_DIMENSIONS.CASTLE_WIDTH / CARGO_PX) / r;
  const s = Math.sqrt(Math.max(0, 1 - z * z)); // how much of the normal lies in the screen
  const nx = Math.cos(a) * s;
  const ny = Math.sin(a) * s;
  const px = -Math.sin(a); // across the legs
  const py = Math.cos(a);
  const bx = cx + nx * r; // where it goes into the ball
  const by = cy + ny * r;
  const seed = hashId(e.id) * 6;
  const at = (along: number, across: number): [number, number] => [
    Math.round(bx + nx * along + px * across),
    Math.round(by + ny * along + py * across),
  ];
  // Round the back, only what's past the ball's edge shows.
  const hidden = ([x, y]: [number, number]) => z < 0 && Math.hypot(x - cx, y - cy) < r - 0.5;
  const keep = (pixels: Px) => pixels.filter((p) => !hidden([p[0], p[1]]));

  // A collar of packed snow where it's stuck in (front half only: the back's is behind the ball).
  if (z > -0.1) {
    for (let k = -3; k <= 3; k++) {
      const [x, y] = at(-0.5, k);
      ctx.fillStyle = SNOW[Math.abs(k) === 3 ? 1 : 0];
      ctx.fillRect(x, y, 1, 1);
    }
  }

  const key = spriteKeyFor(e.enemyType, e.guardianMilestone);
  const pixels = keep(
    key === "slime" ? slimeBlob(at, z, s, now, seed)
    : key === "bat" ? batWing(at, s, now, seed)
    : legs(at, LEGS[key] ?? CLOTH, z, s, now, seed),
  );
  if (z > 0) {
    // Its shadow on the snow, down and to the right (the ball is lit from the upper left).
    ctx.fillStyle = SHADOW;
    for (const [x, y] of pixels) {
      if (Math.hypot(x + 2 - cx, y + 2 - cy) < r - 1) ctx.fillRect(x + 2, y + 2, 1, 1);
    }
  }
  drawOutlined(ctx, pixels);
}

function legs(at: (along: number, across: number) => [number, number], c: Legs, z: number, s: number, now: number, seed: number): Px {
  const out: Px = [];
  for (const side of [-1, 1]) {
    const kick = Math.sin(now / 70 + seed + (side > 0 ? Math.PI : 0));
    const off = side * 1.5;
    const len = (8 + kick * 2) * s; // foreshortened when it points at you
    for (let d = 0; d <= len; d += 0.5) {
      out.push([...at(d, off), c.leg], [...at(d, off + side), c.shade]);
    }
    if (z > 0.55) {
      // Pointing at you: the sole of the boot, wiggling as it kicks.
      const [fx, fy] = at(len, off + side * 0.5 + kick * 0.6);
      for (const [dx, dy, col] of SOLE) out.push([fx + dx, fy + dy, col === "b" ? c.boot : c.sole]);
    } else {
      // Side on: a boot with its toe turned out.
      out.push([...at(len, off), c.boot], [...at(len - 1, off), c.boot], [...at(len, off + side), c.boot], [...at(len, off + side * 2), c.boot]);
    }
  }
  return out;
}

function slimeBlob(at: (along: number, across: number) => [number, number], z: number, s: number, now: number, seed: number): Px {
  // A round blob of goo bulging out of the snow: a half dome on the rim, a whole one on the face.
  const out: Px = [];
  const wob = Math.sin(now / 120 + seed) * 0.4;
  const [cx, cy] = at(2.5 * s, 0);
  const [bx, by] = at(0, 0);
  const [ux, uy] = [cx - bx, cy - by];
  const rad = 3.3 + wob;
  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const d = Math.hypot(dx, dy * (1 + wob * 0.3));
      if (d > rad) continue;
      if ((dx + cx - bx) * ux + (dy + cy - by) * uy < -0.5 && s > 0.6) continue; // still inside the snow
      const lit = Math.hypot(dx + 1.5, dy + 1.5);
      out.push([cx + dx, cy + dy, lit < 1.5 ? SLIME.light : d > rad - 1 ? SLIME.shade : SLIME.body]);
    }
  }
  if (z > 0.2) out.push([cx - 1, cy, SLIME.eye], [cx + 1, cy, SLIME.eye]); // looking at you
  return out;
}

function batWing(at: (along: number, across: number) => [number, number], s: number, now: number, seed: number): Px {
  // One wing flapping out of the snow: a finger bone along its leading edge,
  // membrane widening out to a scalloped trailing edge.
  const out: Px = [];
  const flap = Math.sin(now / 45 + seed);
  const len = 3 + 6 * s;
  for (let d = 0; d <= len; d += 0.5) {
    const f = d / len;
    const lean = flap * 2.5 * f;
    const width = 1 + 3.5 * f;
    const scallop = Math.floor(d) % 3 === 2 ? 1 : 0;
    for (let k = 0.5; k <= width - scallop; k += 0.5) out.push([...at(d, lean + k), k > width - 1.5 ? BAT.wing : BAT.membrane]);
    out.push([...at(d, lean), BAT.bone]);
  }
  return out;
}
