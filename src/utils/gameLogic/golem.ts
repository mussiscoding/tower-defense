import type { Enemy, GolemData, DamageNumber } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import type { ElementData, MageProgress } from "../../types/GameState";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { GAME_TIMING } from "../../constants/gameTiming";
import { SKILL_BASE_VALUES } from "../../data/allSkills";
import { createDamageNumber } from "./uiUtils";
import { grantElementXP } from "./mutations";
import { hurt } from "./damageLedger";

export const GOLEM_RISE_MS = 450; // climbing out of the ground before it moves
export const GOLEM_CRUMBLE_MS = 800; // falling to rubble, then it's gone
const REACH = 34; // px from its centre to an enemy's centre to punch it
const SPEED = 2; // px per tick
const KNOCKBACK_MS = 200;

const centre = (e: Enemy) => ({ x: e.x + 10, y: e.y + 15 });

/**
 * Golems walk to the nearest enemy and punch it (with a small splash and a
 * shove), then crumble when their time is up. Mutates golems and enemies.
 */
export const processGolems = (
  golems: GolemData[],
  enemies: Enemy[],
  elements: Record<ElementType, ElementData>,
  currentTime: number,
  mageProgress?: Record<ElementType, MageProgress>,
): { activeGolems: GolemData[]; damageNumbers: DamageNumber[] } => {
  const damageNumbers: DamageNumber[] = [];
  const activeGolems: GolemData[] = [];

  for (const golem of golems) {
    if (golem.crumbleAt !== undefined) {
      if (currentTime < golem.crumbleAt + GOLEM_CRUMBLE_MS) activeGolems.push(golem);
      continue;
    }
    activeGolems.push(golem);
    if (currentTime >= golem.until) {
      golem.crumbleAt = currentTime;
      continue;
    }
    golem.moving = false;
    if (currentTime < golem.startTime + GOLEM_RISE_MS) continue;

    // The nearest enemy on the field.
    let target: Enemy | undefined;
    let best = Infinity;
    for (const e of enemies) {
      if (e.health <= 0 || e.x > GAME_DIMENSIONS.WIDTH - 20) continue;
      const c = centre(e);
      const d = Math.hypot(c.x - golem.x, c.y - (golem.y - 20));
      if (d < best) {
        best = d;
        target = e;
      }
    }
    if (!target) continue;
    const t = centre(target);
    golem.facing = t.x >= golem.x ? 1 : -1;

    if (best > REACH) {
      const dx = t.x - golem.x;
      const dy = t.y - (golem.y - 20);
      golem.x += (dx / best) * SPEED;
      golem.y += (dy / best) * SPEED;
      golem.moving = true;
      continue;
    }

    if (currentTime - golem.lastPunch < SKILL_BASE_VALUES.EARTH_GOLEM_PUNCH_MS) continue;
    golem.lastPunch = currentTime;
    golem.punchTargetX = t.x;
    golem.punchTargetY = t.y;
    // The punch: full damage to the target, a share to anything right beside it.
    for (const e of enemies) {
      if (e.health <= 0) continue;
      const c = centre(e);
      const isTarget = e.id === target.id;
      if (!isTarget && Math.hypot(c.x - t.x, c.y - t.y) > SKILL_BASE_VALUES.EARTH_GOLEM_SPLASH) continue;
      const dmg = isTarget ? golem.damage : Math.floor(golem.damage / 2);
      hurt(e, dmg, "earth_golem", currentTime);
      if (!e.madness) {
        e.knockback = {
          until: currentTime + KNOCKBACK_MS,
          speed: (SKILL_BASE_VALUES.EARTH_GOLEM_KNOCKBACK / (KNOCKBACK_MS / GAME_TIMING.TICK_MS)) * (isTarget ? 1 : 0.5),
        };
      }
      damageNumbers.push(createDamageNumber(dmg, e.x + 10, e.y - 10, "earth", currentTime, isTarget));
      grantElementXP(elements, "earth", dmg, mageProgress?.earth);
    }
  }

  return { activeGolems, damageNumbers };
};
