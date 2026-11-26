import { drawCanopy, type Tree } from "./fieldRenderer";

// Life in the wood beyond the field, drawn over the painted treeline each
// frame: birds that perch, peck and flit between treetops, and now and then a
// tree rustling as an enemy pushes out of it, shedding a leaf or two. Art-pixel coordinates, same as the treeline canvas.

const SHAKE_MS = 650;
const SHAKE_CHANCE = 0.25;
const SHAKE_COOLDOWN_MS = 4000;
const LEAF_MS = 1400;
const BIRDS = 4;
const FLIGHT_MS = 1500;
const LEAF = ["#7cb050", "#5a8a3a", "#b8d878"];
const BIRD = { body: "#3a62c0", wing: "#22357a", breast: "#f08a3a", beak: "#f4c840", eye: "#10101a" };

const rnd = (a: number, b: number) => {
  const x = Math.sin(a * 9973 + b * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

export function createTreelineLife(trees: Tree[]) {
  // Everything painted over each tree, directly or via a tree that is (later
  // in draw order and overlapping), redrawn in order over a rustling tree so
  // the stacking stays as painted.
  const overlaps = (a: Tree, b: Tree) => Math.abs(a.x - b.x) < a.rad + b.rad && Math.abs(a.y - b.y) < a.rad + b.rad;
  const inFront = trees.map((_, i) => {
    const chain = [i];
    for (let j = i + 1; j < trees.length; j++) if (chain.some((c) => overlaps(trees[c], trees[j]))) chain.push(j);
    return chain.slice(1);
  });
  const perches = trees.filter((t) => t.y > 8);
  const shakes = new Map<number, number>(); // tree index -> start time
  let lastShake = -Infinity;

  /** Sometimes rustle the tree nearest an art-pixel point (an enemy coming out of the wood). */
  const rustleAt = (x: number, y: number, now: number) => {
    if (now - lastShake < SHAKE_COOLDOWN_MS || Math.random() > SHAKE_CHANCE) return;
    let best = -1;
    let bestD = Infinity;
    trees.forEach((t, i) => {
      const d = Math.hypot(t.x - x, (t.y - y) * 1.5);
      if (d < bestD) {
        best = i;
        bestD = d;
      }
    });
    if (best >= 0 && bestD < 20) {
      shakes.set(best, now);
      lastShake = now;
    }
  };

  const birdAt = (k: number, now: number) => {
    const period = 6500 + k * 1700;
    const t = now + k * 2900;
    const seg = Math.floor(t / period);
    const into = t - seg * period;
    const spot = (s: number) => {
      const tree = perches[Math.floor(rnd(k, s) * perches.length)];
      return { x: tree.x + Math.round((rnd(k, s + 0.5) - 0.5) * tree.rad), y: Math.round(tree.y - tree.rad + 1) };
    };
    const from = spot(seg);
    if (into < period - FLIGHT_MS) return { ...from, flying: false, facing: rnd(k, seg + 0.3) < 0.5 ? -1 : 1, into };
    const to = spot(seg + 1);
    const p = (into - (period - FLIGHT_MS)) / FLIGHT_MS;
    const e = p * p * (3 - 2 * p);
    return {
      x: Math.round(from.x + (to.x - from.x) * e),
      y: Math.round(from.y + (to.y - from.y) * e - Math.sin(p * Math.PI) * 14),
      flying: true,
      facing: to.x < from.x ? -1 : 1,
      into,
    };
  };

  return {
    rustleAt,
    draw(ctx: CanvasRenderingContext2D, now: number, width: number, height: number) {
      ctx.clearRect(0, 0, width, height);

      for (const [i, start] of shakes) {
        const t = now - start;
        if (t > LEAF_MS) {
          shakes.delete(i);
          continue;
        }
        const tree = trees[i];
        if (t < SHAKE_MS) {
          drawCanopy(ctx, tree, Math.floor(t / 70) % 2 ? 1 : -1);
          for (const j of inFront[i]) drawCanopy(ctx, trees[j], 0);
        }
        // A few leaves shaken loose, swaying as they fall.
        for (let l = 0; l < 3; l++) {
          const p = (t - l * 120) / (LEAF_MS - 240);
          if (p < 0 || p > 1) continue;
          ctx.globalAlpha = p > 0.75 ? (1 - p) * 4 : 1;
          ctx.fillStyle = LEAF[l];
          const lx = tree.x + (rnd(start, l) - 0.5) * tree.rad * 1.6 + Math.sin(p * 9 + l) * 2;
          ctx.fillRect(Math.round(lx), Math.round(tree.y + p * tree.rad * 1.4), 1, 1);
        }
        ctx.globalAlpha = 1;
      }

      for (let k = 0; k < BIRDS; k++) {
        const b = birdAt(k, now);
        if (b.x < 0 || b.x >= width) continue;
        drawBird(ctx, b.x, b.y, b.facing, b.flying, now, b.into);
      }
    },
  };
}

function drawBird(ctx: CanvasRenderingContext2D, x: number, y: number, facing: number, flying: boolean, now: number, into: number) {
  const px = (dx: number, dy: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x + dx * facing, y + dy, 1, 1);
  };
  if (flying) {
    // Wings beating: up, level, down.
    const WINGS = [
      [[-1, -1], [0, -1], [-1, -2], [0, -3]],
      [[-1, -1], [0, -1], [-2, -1]],
      [[-1, 1], [0, 1], [-1, 2]],
    ];
    for (const dx of [-1, 0, 1]) px(dx, 0, BIRD.body);
    px(1, 1, BIRD.breast);
    px(2, 0, BIRD.beak);
    px(-2, 0, BIRD.wing);
    for (const [dx, dy] of WINGS[Math.floor(now / 80) % 3]) px(dx, dy, BIRD.wing);
    return;
  }
  // Perched, now and then dipping its head to peck.
  const peck = Math.floor(into / 450) % 5 === 3;
  const hy = peck ? 0 : -2;
  px(-2, -1, BIRD.wing);
  for (const dx of [-1, 0, 1]) px(dx, -1, BIRD.body);
  px(-1, -1, BIRD.wing);
  px(-1, 0, BIRD.body);
  px(0, 0, BIRD.breast);
  px(1, 0, BIRD.breast);
  px(1, hy, BIRD.body);
  px(2, hy, BIRD.body);
  px(2, hy, BIRD.eye);
  px(3, hy + (peck ? 1 : 0), BIRD.beak);
}
