import type { SkillContext, SnowBankData } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";

export const iceSnowBankGlobalCast = (context: SkillContext) => {
  const now = Date.now();
  const aliveEnemies = context.enemies.filter((e) => e.health > 0);
  if (aliveEnemies.length === 0) return;

  // Place wall at a random X in the back 60% of the map
  const playAreaStart = GAME_DIMENSIONS.CASTLE_WIDTH;
  const playAreaWidth = GAME_DIMENSIONS.WIDTH - playAreaStart;
  const backZoneStart = playAreaStart + playAreaWidth * 0.4;
  const x = backZoneStart + Math.random() * (playAreaWidth * 0.6);

  const element = context.elements["ice"];
  const baseDamage = element?.baseStats.damage || 8;
  // Damage per tick (50ms) — over 5s (100 ticks) should deal ~2x base damage
  const damagePerTick = Math.max(1, Math.floor((baseDamage * 2) / 100));

  const snowBank: SnowBankData = {
    id: `snowbank_${now}_${Math.random().toString(36).substr(2, 9)}`,
    x,
    width: SKILL_BASE_VALUES.ICE_SNOW_BANK_WIDTH,
    startTime: now,
    duration: SKILL_BASE_VALUES.ICE_SNOW_BANK_DURATION,
    slowEffect: SKILL_BASE_VALUES.ICE_SNOW_BANK_SLOW,
    damagePerTick,
  };

  context.snowBanks.push(snowBank);
};
