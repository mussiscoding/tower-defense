import type { Enemy } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";

// Pixel-art Fatal Bonds: each bond group is joined by sagging chains along the
// shortest set of links (not every pair). Links alternate face-on and edge-on;
// when damage is shared they flare and a glint runs along them.
export const BOND_PX = 2;
export const BOND_W = GAME_DIMENSIONS.WIDTH / BOND_PX;
export const BOND_H = GAME_DIMENSIONS.HEIGHT / BOND_PX;

const LINK = 3; // art px per link
const DIM = { face: "#c00020", edge: "#5a120c" };
const LIT = { face: "#ffcc00", edge: "#ff8a1a" };

type Node = { x: number; y: number; flashing: boolean };

/** Prim's minimum spanning tree: the fewest, shortest chains joining the group. */
function spanningLinks(nodes: Node[]): [Node, Node][] {
  const links: [Node, Node][] = [];
  const inTree = new Set([0]);
  while (inTree.size < nodes.length) {
    let best: [number, number] | null = null;
    let bestD = Infinity;
    for (const i of inTree) {
      for (let j = 0; j < nodes.length; j++) {
        if (inTree.has(j)) continue;
        const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
        if (d < bestD) {
          bestD = d;
          best = [i, j];
        }
      }
    }
    if (!best) break;
    inTree.add(best[1]);
    links.push([nodes[best[0]], nodes[best[1]]]);
  }
  return links;
}

export function drawFatalBonds(ctx: CanvasRenderingContext2D, enemies: Enemy[], now: number) {
  ctx.clearRect(0, 0, BOND_W, BOND_H);
  const groups = new Map<string, Node[]>();
  for (const e of enemies) {
    if (!e.bondGroupId || e.health <= 0) continue;
    const g = groups.get(e.bondGroupId) ?? [];
    g.push({ x: (e.x + 10) / BOND_PX, y: (e.y + 15) / BOND_PX, flashing: !!e.bondFlashUntil && now < e.bondFlashUntil });
    groups.set(e.bondGroupId, g);
  }

  for (const nodes of groups.values()) {
    if (nodes.length < 2) continue;
    const lit = nodes.some((n) => n.flashing);
    const col = lit ? LIT : DIM;
    for (const [a, b] of spanningLinks(nodes)) {
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 1) continue;
      const nx = -(b.y - a.y) / len;
      const ny = (b.x - a.x) / len;
      // Sags in the middle and sways a little.
      const sag = Math.min(6, len * 0.08) * (1 + 0.15 * Math.sin(now / 400 + a.x));
      const glint = lit ? ((now / 3) % (len + 20)) - 10 : -99;
      for (let s = 0; s <= len; s += 0.5) {
        const u = s / len;
        const bow = sag * 4 * u * (1 - u);
        const x = a.x + (b.x - a.x) * u;
        const y = a.y + (b.y - a.y) * u + bow;
        const face = Math.floor(s / LINK) % 2 === 0;
        const near = Math.abs(s - glint) < 2;
        ctx.globalAlpha = lit ? 1 : 0.85;
        if (face) {
          // Face-on link: an open loop, two rails either side of the line.
          ctx.fillStyle = near ? "#ffffff" : col.face;
          ctx.fillRect(Math.round(x + nx), Math.round(y + ny), 1, 1);
          ctx.fillRect(Math.round(x - nx), Math.round(y - ny), 1, 1);
        } else {
          // Edge-on link: a single dark bar through the middle.
          ctx.fillStyle = near ? "#ffe680" : col.edge;
          ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
        }
      }
    }
    ctx.globalAlpha = 1;
  }
}
