import type { SkillContext, SnowBankData } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";

export const iceSnowBankGlobalCast = (context: SkillContext) => {
  const now = Date.now();
  const aliveEnemies = context.enemies.filter((e) => e.health > 0);
  if (aliveEnemies.length === 0) return;

  // Center on a random alive enemy so it always hits at least one
  const target = aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)];
  const x = target.x;

  const element = context.elements["ice"];
  const baseDamage = element?.baseStats.damage || 8;
  // Damage per tick (50ms) — over 5s (100 ticks) should deal ~2x base damage
  const damagePerTick = Math.max(1, Math.floor((baseDamage * 2) / 100));

  const duration = calculateSkillValue(
    SKILL_BASE_VALUES.ICE_SNOW_BANK_DURATION / 1000,
    "ice_snow_bank_duration_upgrade",
    context.purchases
  ) * 1000;

  const hasPermafrost = (context.purchases["ice_snow_bank_permafrost_upgrade"] || 0) > 0;

  const snowBank: SnowBankData = {
    id: `snowbank_${now}_${Math.random().toString(36).substr(2, 9)}`,
    x,
    width: SKILL_BASE_VALUES.ICE_SNOW_BANK_WIDTH,
    startTime: now,
    duration,
    slowEffect: SKILL_BASE_VALUES.ICE_SNOW_BANK_SLOW,
    damagePerTick,
    permafrost: hasPermafrost,
  };

  context.snowBanks.push(snowBank);
};
