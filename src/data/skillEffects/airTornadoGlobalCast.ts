import type { SkillContext, TornadoData } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";


export const airTornadoGlobalCast = (
  context: SkillContext
) => {
  const element = context.elements["air"];
  const baseDamage = element?.baseStats.damage || 5;
  // Small damage per tick — total over 15s (300 ticks) should be meaningful
  const damagePerTick = Math.max(1, Math.floor(baseDamage / 10));

  const now = Date.now();

  // Spawn on a random alive enemy
  const aliveEnemies = context.enemies.filter((e) => e.health > 0);
  if (aliveEnemies.length === 0) return;
  const target = aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)];
  const startX = target.x + 10;
  const startY = target.y + 15;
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
