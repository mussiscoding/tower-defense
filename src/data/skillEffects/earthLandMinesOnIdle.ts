import type { Defender, SkillContext } from "../../types/GameState";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";

const generateLandMineId = (): string => {
  return `mine_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const earthLandMinesOnIdle = (
  defender: Defender,
  context: SkillContext
) => {
  const mineCap = calculateSkillValue(
    SKILL_BASE_VALUES.EARTH_LAND_MINE_CAP,
    "earth_land_mine_cap_upgrade",
    context.purchases,
  );

  // FIFO eviction: remove oldest mine if at cap (oldest is always index 0)
  while (context.landMines.length >= mineCap) {
    context.landMines.shift();
  }

  const element = context.elements[defender.type];
  const baseDamage = (element?.baseStats.damage || 15) * SKILL_BASE_VALUES.EARTH_LAND_MINE_DAMAGE_MULT;
  const hasDamageUpgrade = (context.purchases["earth_land_mine_damage_upgrade"] || 0) > 0;
  const damage = hasDamageUpgrade ? baseDamage * 2 : baseDamage;

  // It only plants when nothing is in range, so put traps near the edge of its
  // range, where the next enemies will walk in, not by the castle.
  const maxX = Math.min(GAME_DIMENSIONS.CASTLE_WIDTH + defender.range, GAME_DIMENSIONS.WIDTH - 40);
  const minX = Math.max(GAME_DIMENSIONS.CASTLE_WIDTH + 100, maxX - SKILL_BASE_VALUES.LAND_MINE_PLANT_BAND);
  const minY = 100;
  const maxY = GAME_DIMENSIONS.HEIGHT - 100;

  context.landMines.push({
    id: generateLandMineId(),
    x: minX + Math.random() * (maxX - minX),
    y: minY + Math.random() * (maxY - minY),
    damage,
    splashRadius: SKILL_BASE_VALUES.LAND_MINE_SPLASH_RADIUS,
    plantedTime: Date.now(),
  });
};
