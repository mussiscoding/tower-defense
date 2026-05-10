import type { SkillContext, AoeZoneData, Enemy } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { createSplashEffect } from "../../utils/gameLogic/arrow";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { calculateSkillValue } from "../../utils/skills";

const MORTAR_RING_DURATION = 1000; // Targeting ring animation before impact
const MORTAR_STAGGER = 400; // Delay between each mortar
const MIN_MORTAR_X = GAME_DIMENSIONS.CASTLE_WIDTH + 20; // Don't land behind castle

/**
 * Score a candidate barrage line: count enemies within the rectangle
 * formed by 5 overlapping circles along the line from (cx, cy) at the given angle.
 */
const scoreBarrageLine = (
  cx: number,
  cy: number,
  angle: number,
  enemies: Enemy[],
  splashRadius: number,
  mortarCount: number
): number => {
  const spacing = splashRadius * 2 * 0.8; // 20% overlap
  const halfLength = ((mortarCount - 1) * spacing) / 2;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  let count = 0;
  for (const enemy of enemies) {
    if (enemy.health <= 0) continue;
    const ex = enemy.x + 10;
    const ey = enemy.y + 15;
    const dx = ex - cx;
    const dy = ey - cy;
    // Project onto barrage axis (along) and perpendicular
    const along = dx * cosA + dy * sinA;
    const perp = Math.abs(-dx * sinA + dy * cosA);
    if (Math.abs(along) <= halfLength + splashRadius && perp <= splashRadius) {
      count++;
    }
  }
  return count;
};

export const earthMortarsGlobalCast = (context: SkillContext) => {
  const aliveEnemies = context.enemies.filter((e) => e.health > 0);
  if (aliveEnemies.length === 0) return;

  const element = context.elements["earth"];
  const baseDamage = element?.baseStats.damage || 15;
  const splashRadius = SKILL_BASE_VALUES.EARTH_MORTAR_SPLASH_RADIUS;
  const mortarCount = calculateSkillValue(
    SKILL_BASE_VALUES.EARTH_MORTAR_COUNT,
    "earth_mortar_count_upgrade",
    context.purchases,
  );
  const hasSmartTargeting = (context.purchases["earth_smart_targeting"] || 0) > 0;
  const now = Date.now();

  const spacing = splashRadius * 2 * 0.8; // 20% overlap on diameter

  let centerX: number;
  let centerY: number;
  let barrageAngle: number;

  if (hasSmartTargeting) {
    // Search radius covers the full barrage length
    const searchRadius = ((mortarCount - 1) * spacing) / 2 + splashRadius;

    // Find the enemy with the most neighbours in the search radius
    let bestEnemy = aliveEnemies[0];
    let bestCount = -1;
    const searchRadiusSq = searchRadius * searchRadius;
    for (const enemy of aliveEnemies) {
      let count = 0;
      for (const other of aliveEnemies) {
        if (other.id === enemy.id) continue;
        const dx = other.x - enemy.x;
        const dy = other.y - enemy.y;
        if (dx * dx + dy * dy <= searchRadiusSq) count++;
      }
      if (count > bestCount) {
        bestCount = count;
        bestEnemy = enemy;
      }
    }
    centerX = bestEnemy.x + 10;
    centerY = bestEnemy.y + 15;

    // Try 12 angles to find the best barrage orientation
    let bestScore = -1;
    barrageAngle = 0;
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 12; // 0 to ~165 degrees (180 is same as 0)
      const score = scoreBarrageLine(centerX, centerY, angle, aliveEnemies, splashRadius, mortarCount);
      if (score > bestScore) {
        bestScore = score;
        barrageAngle = angle;
      }
    }
  } else {
    // Random target, random angle
    const target = aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)];
    centerX = target.x + 10;
    centerY = target.y + 15;
    barrageAngle = Math.random() * Math.PI;
  }

  // Place 5 circles along the line, centered on the chosen point
  const cosA = Math.cos(barrageAngle);
  const sinA = Math.sin(barrageAngle);
  const halfLength = ((mortarCount - 1) * spacing) / 2;

  for (let i = 0; i < mortarCount; i++) {
    const offset = -halfLength + i * spacing;
    let mx = centerX + cosA * offset;
    const my = centerY + sinA * offset;
    mx = Math.max(MIN_MORTAR_X, mx);

    const delay = i * MORTAR_STAGGER;

    // Targeting ring visual
    context.splashEffects.push(
      createSplashEffect(mx, my, splashRadius, now + delay, {
        style: "mortar",
        duration: MORTAR_RING_DURATION,
      })
    );

    // Delayed AoeZone for damage
    const mortarZone: AoeZoneData = {
      id: `mortar_${now}_${i}_${Math.random().toString(36).substr(2, 9)}`,
      x: mx,
      y: my,
      radius: splashRadius,
      startTime: now + delay + MORTAR_RING_DURATION / 2,
      duration: 150,
      slowEffect: 0,
      damagePerTick: baseDamage,
      elementType: "earth",
    };
    context.aoeZones.push(mortarZone);
  }
};
