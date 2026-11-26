import type { Defender, Enemy, SkillContext, SkillVisual, DamageNumber, VortexData, TornadoData, SnowBankData, SweepData, IceWallData, GolemData, AoeZoneData, AttackSpeedBuff, MageProgress, LightningBoltData } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import type { ElementData } from "../../types/GameState";
import { allSkills } from "../../data/allSkills";
import { calculateActualCooldown } from "../skillUtils";
import { createDamageNumber } from "./uiUtils";
import { grantElementXP } from "./mutations";

export interface GlobalSkillResults {
  skillVisuals: SkillVisual[];
  damageNumbers: DamageNumber[];
  vortexes: VortexData[];
  tornados: TornadoData[];
  snowBanks: SnowBankData[];
  sweeps: SweepData[];
  iceWalls: IceWallData[];
  mirrorImages: Defender[];
  golems: GolemData[];
  aoeZones: AoeZoneData[];
  lightningBolts: LightningBoltData[];
  attackSpeedBuff?: AttackSpeedBuff;
}

/**
 * Get all purchased global active skills
 */
const getGlobalSkills = (purchases: Record<string, number>) => {
  return allSkills.filter(
    (skill) =>
      skill.global &&
      skill.onGlobalCast &&
      purchases[skill.id]
  );
};

/**
 * Check if a global skill is off cooldown
 */
const isGlobalSkillReady = (
  skillId: string,
  globalCooldowns: Record<string, number>,
  currentTime: number
): boolean => {
  const readyAt = globalCooldowns[skillId];
  return !readyAt || currentTime >= readyAt;
};

/**
 * Set a global skill on cooldown
 */
const setGlobalCooldown = (
  skillId: string,
  globalCooldowns: Record<string, number>,
  purchases: Record<string, number>,
  currentTime: number
): void => {
  const cooldown = calculateActualCooldown(skillId, purchases);
  if (cooldown > 0) {
    globalCooldowns[skillId] = currentTime + cooldown;
  }
};

/**
 * Process all global skills (earthquake, lightning bolt, vortex).
 * These fire independently of any defender, on their own cooldowns.
 */
export const processGlobalSkills = (
  enemies: Enemy[],
  purchases: Record<string, number>,
  elements: Record<ElementType, ElementData>,
  globalCooldowns: Record<string, number>,
  currentTime: number,
  mageProgress?: Record<ElementType, MageProgress>
): GlobalSkillResults => {
  const results: GlobalSkillResults = {
    skillVisuals: [],
    damageNumbers: [],
    vortexes: [],
    tornados: [],
    snowBanks: [],
    sweeps: [],
    iceWalls: [],
    mirrorImages: [],
    golems: [],
    aoeZones: [],
    lightningBolts: [],
  };

  // Only process if there are enemies alive
  if (!enemies.some((e) => e.health > 0)) return results;

  const globalSkills = getGlobalSkills(purchases);

  for (const skill of globalSkills) {
    if (!isGlobalSkillReady(skill.id, globalCooldowns, currentTime)) continue;

    // Create a context for the skill to write into
    const skillContext: SkillContext = {
      purchases,
      elements,
      enemies,
      arrows: [],
      skillVisuals: [],
      bonusDamage: [],
      vortexes: [],
      tornados: [],
      snowBanks: [],
      sweeps: [],
      iceWalls: [],
      mirrorImages: [],
      golems: [],
      aoeZones: [],
      landMines: [],
      flowers: [],
      predictedArrowDamage: new Map(),
      damageNumbers: [],
      coneEffects: [],
      lightningBolts: [],
    };

    skill.onGlobalCast!(skillContext);

    // Collect results
    results.skillVisuals.push(...skillContext.skillVisuals);
    results.vortexes.push(...skillContext.vortexes);
    results.tornados.push(...skillContext.tornados);
    results.snowBanks.push(...skillContext.snowBanks);
    results.sweeps.push(...(skillContext.sweeps ?? []));
    results.iceWalls.push(...(skillContext.iceWalls ?? []));
    results.mirrorImages.push(...(skillContext.mirrorImages ?? []));
    results.golems.push(...(skillContext.golems ?? []));
    results.aoeZones.push(...skillContext.aoeZones);
    results.lightningBolts.push(...skillContext.lightningBolts);
    if (skillContext.attackSpeedBuff) {
      results.attackSpeedBuff = skillContext.attackSpeedBuff;
    }

    // Grant XP and create damage numbers from bonus damage
    for (const bonus of skillContext.bonusDamage) {
      results.damageNumbers.push(
        createDamageNumber(bonus.amount, bonus.x, bonus.y, bonus.elementType, currentTime)
      );
      if (bonus.elementType) {
        grantElementXP(
          elements,
          bonus.elementType as ElementType,
          bonus.amount,
          mageProgress?.[bonus.elementType as ElementType]
        );
      }
    }

    // Set cooldown
    setGlobalCooldown(skill.id, globalCooldowns, purchases, currentTime);

    console.log(`🌍 Global skill fired: ${skill.name}`);
  }

  return results;
};
