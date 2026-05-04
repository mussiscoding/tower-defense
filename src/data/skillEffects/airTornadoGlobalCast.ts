import type { SkillContext, TornadoData } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";

export const airTornadoGlobalCast = (
  context: SkillContext
) => {
  const element = context.elements["air"];
  const baseDamage = element?.baseStats.damage || 5;
  // Small damage per tick — total over 15s (300 ticks) should be meaningful
  const damagePerTick = Math.max(1, Math.floor(baseDamage / 10));

  const now = Date.now();

  // Spawn at random position in the play area
  const startX = GAME_DIMENSIONS.CASTLE_WIDTH + 50 + Math.random() * (GAME_DIMENSIONS.WIDTH - GAME_DIMENSIONS.CASTLE_WIDTH - 100);
  const startY = 50 + Math.random() * (GAME_DIMENSIONS.HEIGHT - 100);
  const angle = (Math.random() * Math.PI) - Math.PI / 2; // -90 to +90 degrees (always rightward)

  const tornado: TornadoData = {
    id: `tornado_${now}_${Math.random().toString(36).substr(2, 9)}`,
    x: startX,
    y: startY,
    radius: SKILL_BASE_VALUES.AIR_TORNADO_RADIUS,
    damagePerTick,
    speed: SKILL_BASE_VALUES.AIR_TORNADO_SPEED,
    startTime: now,
    duration: SKILL_BASE_VALUES.AIR_TORNADO_DURATION,
    directionX: Math.cos(angle),
    directionY: Math.sin(angle),
    accumulatedDamage: new Map(),
    ticksSinceFlush: 0,
  };

  context.tornados.push(tornado);
};
