import type { Enemy, IceWallData, DamageNumber } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import type { ElementData, MageProgress } from "../../types/GameState";
import { GAME_TIMING } from "../../constants/gameTiming";
import { SKILL_BASE_VALUES } from "../../data/allSkills";
import { createDamageNumber } from "./uiUtils";
import { grantElementXP } from "./mutations";
import { hurt } from "./damageLedger";

export const ICE_WALL_HALF = 20; // half the wall's thickness, px
export const ICE_WALL_SHATTER_MS = 600; // how long the shards fly after it breaks

const isStanding = (wall: IceWallData, currentTime: number) => wall.brokenAt === undefined && currentTime >= wall.startTime;

/**
 * Stop an enemy that's moving into a standing wall at the wall's face. Enemies
 * already past (left of) a wall aren't affected.
 */
export const blockAtIceWalls = (oldX: number, newX: number, walls: IceWallData[] | undefined, currentTime: number) => {
  if (!walls) return newX;
  for (const wall of walls) {
    if (!isStanding(wall, currentTime)) continue;
    const face = wall.x + ICE_WALL_HALF;
    if (oldX >= wall.x - 2 && newX < face) newX = face;
  }
  return newX;
};

/**
 * Wear each standing wall down by the enemies pressing against it (each takes
 * 1ms of its strength per ms); when it breaks, or reaches its maximum life, it
 * shatters, hitting the enemies packed behind it. Mutates walls and enemies.
 */
export const processIceWalls = (
  walls: IceWallData[],
  enemies: Enemy[],
  elements: Record<ElementType, ElementData>,
  currentTime: number,
  mageProgress?: Record<ElementType, MageProgress>,
): { activeWalls: IceWallData[]; damageNumbers: DamageNumber[] } => {
  const damageNumbers: DamageNumber[] = [];
  const activeWalls: IceWallData[] = [];

  for (const wall of walls) {
    if (wall.brokenAt !== undefined) {
      if (currentTime < wall.brokenAt + ICE_WALL_SHATTER_MS) activeWalls.push(wall);
      continue;
    }
    activeWalls.push(wall);
    if (currentTime < wall.startTime) continue;

    const face = wall.x + ICE_WALL_HALF;
    wall.pressing = enemies.filter((e) => e.health > 0 && e.x >= wall.x - 2 && e.x <= face + 3).length;
    wall.hp -= GAME_TIMING.TICK_MS * wall.pressing;
    if (wall.hp > 0 && currentTime - wall.startTime < SKILL_BASE_VALUES.ICE_WALL_MAX_LIFE) continue;

    // Shatter: the shards hit everything crowded behind the wall.
    wall.brokenAt = currentTime;
    for (const enemy of enemies) {
      if (enemy.health <= 0 || enemy.x < wall.x - 10 || enemy.x > face + SKILL_BASE_VALUES.ICE_WALL_SHATTER_RANGE) continue;
      hurt(enemy, wall.shatterDamage, "ice_wall", currentTime);
      damageNumbers.push(createDamageNumber(wall.shatterDamage, enemy.x + 10, enemy.y - 10, "ice", currentTime));
      grantElementXP(elements, "ice", wall.shatterDamage, mageProgress?.ice);
    }
  }

  return { activeWalls, damageNumbers };
};
