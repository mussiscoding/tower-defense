import type { Defender, Enemy } from "../../types/GameState";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";

/**
 * Get enemies within defender range that are not predicted to die
 * Common logic used by both findNearestEnemy and findBestEarthTarget
 */
const getEnemiesInRange = (
  defender: Defender,
  enemies: Enemy[],
  predictedArrowDamage: Map<string, number>
): Enemy[] => {
  return enemies.filter((enemy) => {
    const distanceFromCastle = enemy.x - GAME_DIMENSIONS.CASTLE_WIDTH; // Castle is at x=75

    // Range check
    if (distanceFromCastle > defender.range) {
      return false;
    }

    // Check if enemy will be dead from predicted damage
    const totalPredictedDamage = predictedArrowDamage.get(enemy.id) || 0;
    const finalPredictedHealth = enemy.health - totalPredictedDamage;

    return finalPredictedHealth > 0;
  });
};

/**
 * Find the nearest enemy to the castle within defender range
 * Used by most defenders for basic targeting
 */
export const findNearestEnemy = (
  defender: Defender,
  enemies: Enemy[],
  predictedArrowDamage: Map<string, number>
): Enemy | null => {
  const enemiesInRange = getEnemiesInRange(
    defender,
    enemies,
    predictedArrowDamage
  );

  if (enemiesInRange.length === 0) {
    return null;
  }

  // Find the nearest enemy (closest to castle)
  const target = enemiesInRange.reduce((nearest, enemy) => {
    const nearestDistance = nearest.x - GAME_DIMENSIONS.CASTLE_WIDTH;
    const enemyDistance = enemy.x - GAME_DIMENSIONS.CASTLE_WIDTH;
    return enemyDistance < nearestDistance ? enemy : nearest;
  });

  return target;
};

/**
 * Calculate enemy density score for Earth defenders
 * Higher score means more enemies within splash radius
 */
export const calculateEnemyDensityScore = (
  enemy: Enemy,
  allEnemies: Enemy[],
  splashRadius: number
): number => {
  const splashRadiusSq = splashRadius * splashRadius;
  const nearbyEnemies = allEnemies.filter((other) => {
    if (other.id === enemy.id) return false;

    const dx = other.x - enemy.x;
    const dy = other.y - enemy.y;
    return dx * dx + dy * dy <= splashRadiusSq;
  });

  return nearbyEnemies.length;
};

/**
 * Find the best target for Earth defenders based on enemy density
 * Prioritizes enemies surrounded by the most other enemies for maximum splash damage
 */
export const findBestSplashEnemy = (
  defender: Defender,
  enemies: Enemy[],
  predictedArrowDamage: Map<string, number>,
  splashRadius: number
): Enemy | null => {
  if (!splashRadius) {
    // Fallback to nearest enemy if no Earth element data
    return findNearestEnemy(
      defender,
      enemies,
      predictedArrowDamage
    );
  }

  // Get enemies in range using shared logic
  const enemiesInRange = getEnemiesInRange(
    defender,
    enemies,
    predictedArrowDamage
  );

  if (enemiesInRange.length === 0) {
    return null;
  }

  // Calculate density scores for all enemies in range
  const enemiesWithScores = enemiesInRange.map((enemy) => ({
    enemy,
    densityScore: calculateEnemyDensityScore(enemy, enemies, splashRadius),
  }));

  // Find the enemy with the highest density score
  const bestTarget = enemiesWithScores.reduce((best, current) =>
    current.densityScore > best.densityScore ? current : best
  );

  // If all enemies have the same density (0 or 1), fall back to nearest enemy
  if (bestTarget.densityScore <= 1) {
    return findNearestEnemy(
      defender,
      enemies,
      predictedArrowDamage
    );
  }

  return bestTarget.enemy;
};

export interface BarragePoint {
  x: number;
  y: number;
}

const scoreBarrageLine = (
  cx: number,
  cy: number,
  angle: number,
  enemies: Enemy[],
  radius: number,
  halfLength: number,
): number => {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const boundAlong = halfLength + radius;
  let hits = 0;
  for (const enemy of enemies) {
    const ex = enemy.x + 10;
    const ey = enemy.y + 15;
    const dx = ex - cx;
    const dy = ey - cy;
    const along = dx * cosA + dy * sinA;
    const perp = Math.abs(-dx * sinA + dy * cosA);
    if (Math.abs(along) <= boundAlong && perp <= radius) hits++;
  }
  return hits;
};

/**
 * Pick `count` evenly-spaced positions along a line that catches the most enemies:
 * anchor is the enemy with the densest neighbourhood within a line-sized radius,
 * orientation is picked from `angleSteps` angles by hits along the line.
 * `overlap` is the ratio of adjacent hitbox spacing to diameter (e.g. 0.85 = 15% overlap).
 * Caller is expected to pass already-alive enemies.
 */
export const planBarrageLine = (
  aliveEnemies: Enemy[],
  radius: number,
  count: number,
  overlap: number = 0.8,
  angleSteps: number = 12,
): BarragePoint[] | null => {
  if (aliveEnemies.length === 0) return null;

  const spacing = radius * 2 * overlap;
  const halfLength = ((count - 1) * spacing) / 2;
  const searchRadius = halfLength + radius;

  let anchor = aliveEnemies[0];
  let bestNeighbours = -1;
  for (const enemy of aliveEnemies) {
    const neighbours = calculateEnemyDensityScore(enemy, aliveEnemies, searchRadius);
    if (neighbours > bestNeighbours) {
      bestNeighbours = neighbours;
      anchor = enemy;
    }
  }

  const centerX = anchor.x + 10;
  const centerY = anchor.y + 15;

  let bestAngle = 0;
  let bestScore = -1;
  for (let i = 0; i < angleSteps; i++) {
    const angle = (i * Math.PI) / angleSteps;
    const score = scoreBarrageLine(centerX, centerY, angle, aliveEnemies, radius, halfLength);
    if (score > bestScore) {
      bestScore = score;
      bestAngle = angle;
    }
  }

  const cosA = Math.cos(bestAngle);
  const sinA = Math.sin(bestAngle);
  const positions: BarragePoint[] = [];
  for (let i = 0; i < count; i++) {
    const offset = -halfLength + i * spacing;
    positions.push({
      x: centerX + cosA * offset,
      y: centerY + sinA * offset,
    });
  }
  return positions;
};

/**
 * Where an area skill lands: an enemy picked at random, weighted by the square
 * of how many enemies are within `radius` of it (itself included). Big clusters
 * are much likelier than stragglers but not certain, so area skills cast close
 * together tend to land in different places.
 */
export const pickWeightedCluster = (enemies: Enemy[], radius: number): Enemy | undefined => {
  if (enemies.length === 0) return undefined;
  const weights = enemies.map((e) => {
    const n = enemies.filter((o) => Math.hypot(o.x - e.x, o.y - e.y) <= radius).length;
    return n * n;
  });
  let roll = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < enemies.length; i++) {
    roll -= weights[i];
    if (roll < 0) return enemies[i];
  }
  return enemies[enemies.length - 1];
};
