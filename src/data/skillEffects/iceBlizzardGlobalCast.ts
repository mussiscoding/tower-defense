import { GAME_TIMING } from "../../constants/gameTiming";
import type { SkillContext, AoeZoneData } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";
import { createSkillVisual } from "../../utils/gameLogic/arrow";
import { pickWeightedCluster } from "../../utils/gameLogic/targeting";

export const iceBlizzardGlobalCast = (context: SkillContext) => {
  const now = Date.now();
  const aliveEnemies = context.enemies.filter((e) => e.health > 0);
  if (aliveEnemies.length === 0) return;

  const duration = SKILL_BASE_VALUES.ICE_BLIZZARD_DURATION;
  const iceDamage = context.elements.ice?.baseStats.damage ?? 8;
  const damagePerTick = Math.max(1, Math.floor((iceDamage * SKILL_BASE_VALUES.ICE_BLIZZARD_DAMAGE_MULT) / (duration / GAME_TIMING.TICK_MS)));

  const radius = calculateSkillValue(
    SKILL_BASE_VALUES.ICE_BLIZZARD_RADIUS,
    "ice_blizzard_area_upgrade",
    context.purchases
  );
  // Centre on a cluster, likelier the bigger it is.
  const target = pickWeightedCluster(aliveEnemies, radius)!;
  const x = target.x + 10;
  const y = target.y + 15;

  const blizzard: AoeZoneData = {
    id: `blizzard_${now}_${Math.random().toString(36).substr(2, 9)}`,
    x,
    y,
    radius,
    startTime: now,
    duration,
    slowEffect: SKILL_BASE_VALUES.ICE_BLIZZARD_SLOW,
    damagePerTick,
    elementType: "ice",
    source: "ice_blizzard",
  };

  context.aoeZones.push(blizzard);
  context.skillVisuals.push(
    createSkillVisual(x, y, radius, now, { style: "blizzard", duration }),
  );
};
