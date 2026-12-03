import type { SkillContext, AoeZoneData } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { createSkillVisual } from "../../utils/gameLogic/arrow";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { planBarrageLine } from "../../utils/gameLogic/targeting";

const FLAME_COLUMN_STAGGER = 300;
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
        duration: SKILL_BASE_VALUES.FIRE_FLAME_COLUMN_MS,
      }),
    );

    // AoeZone here is a short damage pulse timed to the eruption, not a lingering hazard
    const zone: AoeZoneData = {
      id: `flame_column_${now}_${i}_${Math.random().toString(36).slice(2, 11)}`,
      x: cx,
      y: cy,
      radius: columnRadius,
      startTime: now + delay + SKILL_BASE_VALUES.FIRE_FLAME_COLUMN_ERUPT_MS,
      duration: FLAME_COLUMN_DAMAGE_DURATION,
      slowEffect: 0,
      damagePerTick: baseDamage,
      elementType: "fire",
      source: "fire_flame_column",
    };
    context.aoeZones.push(zone);
  });
};
