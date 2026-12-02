import type { Enemy } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { enemySpriteSize } from "../utils/enemySpriteKey";
import { drawOutlined, madnessOrbPixels } from "./projectileRenderer";

// Status effects drawn over enemies on one field canvas (2 screen px per art
// pixel): Madness orbs circling above maddened enemies' heads, and stars
// circling stunned ones. Stateless: the
// orbit's phase comes from the time and the enemy's id.
export const STATUS_PX = 2;
export const STATUS_W = GAME_DIMENSIONS.WIDTH / STATUS_PX;
export const STATUS_H = GAME_DIMENSIONS.HEIGHT / STATUS_PX;

const STAR = "#ffe680";
const STAR_CORE = "#ffffff";

const hashId = (id: string) => {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return (h >>> 0) / 4294967296;
};

export function drawEnemyStatus(ctx: CanvasRenderingContext2D, enemies: Enemy[], now: number) {
  ctx.clearRect(0, 0, STATUS_W, STATUS_H);
  for (const e of enemies) {
    if (e.carried) continue;
    const stunned = e.stunUntil !== undefined && now < e.stunUntil;
    if (e.health <= 0 || (!e.madness && !stunned)) continue;
    const size = enemySpriteSize(e.enemyType, e.guardianMilestone);
    const cx = (e.x + size.w / 2) / STATUS_PX;
    const head = (e.y + size.h / 2 - (size.h * size.scale) / 2) / STATUS_PX;
    const orbitY = head - 9; // clear of the health bar
    const seed = hashId(e.id);
    if (stunned) {
      // Three stars wheeling round above the head.
      for (let k = 0; k < 3; k++) {
        const a = now / 220 + (k / 3) * Math.PI * 2 + seed * 6;
        const sx = Math.round(cx + Math.cos(a) * 6);
        const sy = Math.round(orbitY + Math.sin(a) * 2);
        drawOutlined(ctx, [[sx, sy, STAR_CORE], [sx - 1, sy, STAR], [sx + 1, sy, STAR], [sx, sy - 1, STAR], [sx, sy + 1, STAR]]);
      }
    }
    if (!e.madness) continue;
    // Three small Madness orbs circling above the head.
    for (let k = 0; k < 3; k++) {
      const a = now / 260 + (k / 3) * Math.PI * 2 + seed * 6;
      drawOutlined(ctx, madnessOrbPixels(Math.round(cx + Math.cos(a) * 6), Math.round(orbitY + Math.sin(a) * 2), 1.5, now + k * 120));
    }
  }
}
