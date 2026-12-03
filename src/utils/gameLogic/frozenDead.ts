import type { DamageNumber, ElementData, Enemy, MageProgress, ThrallData } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import { SKILL_BASE_VALUES } from "../../data/allSkills";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { GAME_TIMING } from "../../constants/gameTiming";
import { calculateSkillValue } from "../skills";
import { createDamageNumber } from "./uiUtils";
import { grantElementXP } from "./mutations";
import { hurt } from "./damageLedger";

const REACH = 32; // px ahead of a thrall that it can punch
const LANE = 22; // px above or below it that still counts as in its way
const CONE = Math.tan(Math.PI / 6); // it goes after enemies within 30° either side of straight ahead
const STOP_SHORT = 180; // px before the forest edge where it waits for the next wave

/** Enemies that died frozen or slowed this tick rise as thralls, up to the cap. */
export const raiseFrozenDead = (
  thralls: ThrallData[],
  kills: Enemy[],
  purchases: Record<string, number>,
  currentTime: number,
): ThrallData[] => {
  if (!purchases["ice_frozen_dead"]) return thralls;
  const max = calculateSkillValue(SKILL_BASE_VALUES.ICE_FROZEN_DEAD_MAX, "ice_frozen_dead_max_upgrade", purchases);
  const out = [...thralls];
  const seen = new Set<string>();
  for (const e of kills) {
    if (out.length >= max) break;
    if (seen.has(e.id)) continue;
    seen.add(e.id);
    const frozen = e.freezeUntil !== undefined && currentTime < e.freezeUntil;
    const slowed = !!e.slowEffect && e.slowEndTime !== undefined && currentTime < e.slowEndTime;
    if (!frozen && !slowed) continue;
    out.push({
      id: `thrall_${e.id}`,
      x: Math.max(GAME_DIMENSIONS.CASTLE_WIDTH, e.x),
      y: e.y,
      enemyType: e.enemyType,
      guardianMilestone: e.guardianMilestone,
      punch: Math.max(1, Math.floor(e.maxHealth * SKILL_BASE_VALUES.ICE_FROZEN_DEAD_DPS * (SKILL_BASE_VALUES.ICE_FROZEN_DEAD_PUNCH_MS / 1000))),
      startTime: currentTime,
      until: currentTime + SKILL_BASE_VALUES.ICE_FROZEN_DEAD_LIFE_MS,
      lastPunch: 0,
    });
  }
  return out;
};

/**
 * Each thrall walks back towards the forest until an enemy is in its way, then
 * holds that enemy there and punches it until one of them is gone. Mutates
 * enemies (health, and position: a held enemy can't walk past it).
 */
export const processFrozenDead = (
  thralls: ThrallData[],
  enemies: Enemy[],
  elements: Record<ElementType, ElementData>,
  currentTime: number,
  mageProgress?: Record<ElementType, MageProgress>,
): { thralls: ThrallData[]; damageNumbers: DamageNumber[] } => {
  const damageNumbers: DamageNumber[] = [];
  const alive = thralls.filter((t) => currentTime < t.until);
  const crumbling = SKILL_BASE_VALUES.ICE_FROZEN_DEAD_CRUMBLE_MS;

  for (const t of alive) {
    if (currentTime < t.startTime + SKILL_BASE_VALUES.ICE_FROZEN_DEAD_RISE_MS || currentTime > t.until - crumbling) continue;
    let target = enemies.find((e) => e.id === t.targetId && e.health > 0 && !e.carried && !e.airborne);
    if (!target) {
      for (const e of enemies) {
        if (e.health <= 0 || e.carried || e.airborne || Math.abs(e.y - t.y) > LANE) continue;
        if (e.x < t.x - 4 || e.x > t.x + REACH) continue;
        if (!target || e.x < target.x) target = e;
      }
    }
    t.targetId = target?.id;
    if (!target) {
      // Walk at the nearest enemy in a 30° cone ahead, on a slight angle so they
      // meet; with none, walk on and wait short of the forest for the next wave.
      let prey: Enemy | undefined;
      let preyDist = Infinity;
      for (const e of enemies) {
        if (e.health <= 0 || e.carried || e.airborne) continue;
        const dx = e.x - t.x;
        const dy = e.y - t.y;
        if (dx <= 0 || Math.abs(dy) > dx * CONE) continue;
        const d = Math.hypot(dx, dy);
        if (d < preyDist) {
          prey = e;
          preyDist = d;
        }
      }
      const step = (SKILL_BASE_VALUES.ICE_FROZEN_DEAD_SPEED * GAME_TIMING.TICK_MS) / 1000;
      t.moving = true;
      if (prey) {
        const dx = prey.x - (REACH - 4) - t.x;
        const dy = prey.y - t.y;
        const d = Math.hypot(dx, dy) || 1;
        t.x += (dx / d) * Math.min(step, d);
        t.y += (dy / d) * Math.min(step, d);
      } else if (t.x + step <= GAME_DIMENSIONS.WIDTH - STOP_SHORT) {
        t.x += step;
      } else {
        t.moving = false; // waiting for the next wave
      }
      continue;
    }
    t.moving = false;
    target.x = Math.max(target.x, t.x + REACH - 2); // held at arm's length, face to face
    if (currentTime - t.lastPunch < SKILL_BASE_VALUES.ICE_FROZEN_DEAD_PUNCH_MS) continue;
    t.lastPunch = currentTime;
    hurt(target, t.punch, "ice_frozen_dead", currentTime);
    damageNumbers.push(createDamageNumber(t.punch, target.x + 10, target.y - 10, "ice", currentTime));
    grantElementXP(elements, "ice", t.punch, mageProgress?.ice);
  }
  return { thralls: alive, damageNumbers };
};
