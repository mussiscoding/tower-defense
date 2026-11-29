import type { Defender, EchoState } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { MAGE_BODY } from "../constants/mageLayout";

// Echo's window, drawn on one field canvas (2 screen px per art pixel): earthen
// runes wheeling round every mage, a green glow pulsing along the castle wall's
// face, and a ripple running down the wall as the window opens.
export const ECHO_PX = 2;
export const ECHO_W = GAME_DIMENSIONS.WIDTH / ECHO_PX;
export const ECHO_H = GAME_DIMENSIONS.HEIGHT / ECHO_PX;

const OUTLINE = "#1a2a10";
const RUNE = ["#b8d878", "#7cb050", "#e8ffd0"];
const WALL_X = GAME_DIMENSIONS.CASTLE_WIDTH / ECHO_PX;

// Tiny 3x3 rune glyphs (1 = lit).
const GLYPHS = [
  [1, 0, 1, 0, 1, 0, 1, 0, 1],
  [0, 1, 0, 1, 1, 1, 0, 1, 0],
  [1, 1, 0, 0, 1, 0, 0, 1, 1],
  [1, 0, 0, 1, 1, 1, 0, 0, 1],
];

export function drawEcho(ctx: CanvasRenderingContext2D, echo: EchoState, defenders: Defender[], now: number) {
  ctx.clearRect(0, 0, ECHO_W, ECHO_H);
  if (now >= echo.until) return;
  const fadeIn = Math.min(1, (now - echo.from) / 250);
  const fadeOut = Math.min(1, (echo.until - now) / 400);
  const a = Math.max(0, Math.min(fadeIn, fadeOut));
  const dot = (x: number, y: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  };

  // The wall's face glows, pulsing, with a ripple running down it as the window opens.
  const ripple = (now - echo.from) / 700;
  for (let y = 0; y < ECHO_H; y++) {
    const pulse = 0.55 + 0.3 * Math.sin(now / 180 + y / 9);
    const near = ripple < 1 ? Math.max(0, 1 - Math.abs(y / ECHO_H - ripple) * 8) : 0;
    ctx.globalAlpha = a * Math.min(1, pulse + near);
    dot(WALL_X - 2, y, RUNE[1]);
    dot(WALL_X - 1, y, RUNE[near > 0.3 ? 2 : 0]);
    dot(WALL_X, y, RUNE[(y + Math.floor(now / 90)) % 3 === 0 ? 2 : 1]);
    if (near > 0.2) {
      dot(WALL_X + 1, y, RUNE[2]);
      dot(WALL_X - 3, y, RUNE[0]);
    }
  }

  // Runes wheeling round each mage, each glyph pixel a 2x2 block so they read.
  for (const d of defenders) {
    const cx = (d.x + MAGE_BODY.x) / ECHO_PX;
    const cy = (d.y + MAGE_BODY.y) / ECHO_PX;
    for (let k = 0; k < 4; k++) {
      const ang = now / 500 + (k / 4) * Math.PI * 2;
      const rx = Math.round(cx + Math.cos(ang) * 16) - 3;
      const ry = Math.round(cy + Math.sin(ang) * 7) - 3;
      const glyph = GLYPHS[k];
      ctx.globalAlpha = a * (0.7 + 0.3 * Math.sin(ang)); // dimmer as they pass behind
      ctx.fillStyle = OUTLINE;
      for (let i = 0; i < 9; i++) if (glyph[i]) ctx.fillRect(rx + (i % 3) * 2 - 1, ry + Math.floor(i / 3) * 2 - 1, 4, 4);
      for (let i = 0; i < 9; i++) {
        if (!glyph[i]) continue;
        ctx.fillStyle = RUNE[(k + i) % 3];
        ctx.fillRect(rx + (i % 3) * 2, ry + Math.floor(i / 3) * 2, 2, 2);
      }
    }
  }
  ctx.globalAlpha = 1;
}
