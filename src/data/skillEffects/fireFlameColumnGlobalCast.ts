import type { SkillContext, AoeZoneData } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { createSkillVisual } from "../../utils/gameLogic/arrow";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { planBarrageLine } from "../../utils/gameLogic/targeting";

const FLAME_COLUMN_FRAMES = 5;
const FLAME_COLUMN_FRAME_MS = 130;
const FLAME_COLUMN_ANIMATION_MS = FLAME_COLUMN_FRAME_MS * FLAME_COLUMN_FRAMES;
const FLAME_COLUMN_STAGGER = FLAME_COLUMN_FRAME_MS;
const FLAME_COLUMN_DAMAGE_OFFSET = 2 * FLAME_COLUMN_FRAME_MS; // damage lands on frame 3
const FLAME_COLUMN_DAMAGE_DURATION = 100;
const FLAME_COLUMN_OVERLAP = 0.85;
const MIN_COLUMN_X = GAME_DIMENSIONS.CASTLE_WIDTH + 20;

export const fireFlameColumnGlobalCast = (context: SkillContext) => {
  const aliveEnemies = context.enemies.filter((e) => e.health > 0);
  if (aliveEnemies.length === 0) return;

  const element = context.elements["fire"];
  const baseDamage = element?.baseStats.damage || 9;
  const columnCount = SKILL_BASE_VALUES.FIRE_FLAME_COLUMN_COUNT;
  const columnRadius = SKILL_BASE_VALUES.FIRE_FLAME_COLUMN_RADIUS;
  const now = Date.now();

  const positions = planBarrageLine(aliveEnemies, columnRadius, columnCount, FLAME_COLUMN_OVERLAP);
  if (!positions) return;

  positions.forEach((pos, i) => {
    const cx = Math.max(MIN_COLUMN_X, pos.x);
    const cy = pos.y;
    const delay = i * FLAME_COLUMN_STAGGER;

    context.skillVisuals.push(
      createSkillVisual(cx, cy, columnRadius, now + delay, {
        style: "flame_column",
        duration: FLAME_COLUMN_ANIMATION_MS,
      }),
    );

    // AoeZone here is a one-tick damage pulse timed to the sprite's frame 3, not a lingering hazard
    const zone: AoeZoneData = {
      id: `flame_column_${now}_${i}_${Math.random().toString(36).slice(2, 11)}`,
      x: cx,
      y: cy,
      radius: columnRadius,
      startTime: now + delay + FLAME_COLUMN_DAMAGE_OFFSET,
      duration: FLAME_COLUMN_DAMAGE_DURATION,
      slowEffect: 0,
      damagePerTick: baseDamage,
      elementType: "fire",
    };
    context.aoeZones.push(zone);
  });
};
