import type { Defender, EchoState, Enemy, Skill, SkillContext, SkillVisual, DamageNumber, VortexData, TornadoData, SnowBankData, SweepData, IceWallData, GolemData, DragonData, AoeZoneData, AttackSpeedBuff, MageProgress, LightningBoltData } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import type { ElementData } from "../../types/GameState";
import { allSkills, SKILL_BASE_VALUES } from "../../data/allSkills";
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
  dragons: DragonData[];
  aoeZones: AoeZoneData[];
  lightningBolts: LightningBoltData[];
  attackSpeedBuff?: AttackSpeedBuff;
  echoUntil?: number;
  iceLensUntil?: number;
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

/** Skills Echo never repeats: itself, and Mirror Image (a second set of copies is too much). */
const NOT_ECHOED = new Set(["earth_echo", "air_mirror_image"]);
export const isEchoable = (skillId: string) => !NOT_ECHOED.has(skillId);

/** Cast one global skill and collect what it made into `results`. */
const castGlobalSkill = (
  skill: Skill,
  enemies: Enemy[],
  purchases: Record<string, number>,
  elements: Record<ElementType, ElementData>,
  currentTime: number,
  results: GlobalSkillResults,
  mageProgress: Record<ElementType, MageProgress> | undefined,
  isEcho: boolean,
) => {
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
    dragons: [],
    aoeZones: [],
    landMines: [],
    flowers: [],
    predictedArrowDamage: new Map(),
    damageNumbers: [],
    coneEffects: [],
    lightningBolts: [],
  };

  skill.onGlobalCast!(skillContext);

  results.skillVisuals.push(...skillContext.skillVisuals.map((v) => (isEcho ? { ...v, echo: true } : v)));
  results.vortexes.push(...skillContext.vortexes);
  results.tornados.push(...skillContext.tornados);
  results.snowBanks.push(...skillContext.snowBanks);
  results.sweeps.push(...(skillContext.sweeps ?? []));
  results.iceWalls.push(...(skillContext.iceWalls ?? []));
  results.mirrorImages.push(...(skillContext.mirrorImages ?? []));
  results.golems.push(...(skillContext.golems ?? []));
  results.dragons.push(...(skillContext.dragons ?? []));
  results.aoeZones.push(...skillContext.aoeZones);
  results.lightningBolts.push(...skillContext.lightningBolts);
  if (skillContext.attackSpeedBuff) results.attackSpeedBuff = skillContext.attackSpeedBuff;
  if (skillContext.echoUntil) results.echoUntil = skillContext.echoUntil;
  if (skillContext.iceLensUntil) results.iceLensUntil = skillContext.iceLensUntil;

  // Grant XP and create damage numbers from bonus damage
  for (const bonus of skillContext.bonusDamage) {
    results.damageNumbers.push(createDamageNumber(bonus.amount, bonus.x, bonus.y, bonus.elementType, currentTime));
    if (bonus.elementType) {
      grantElementXP(elements, bonus.elementType as ElementType, bonus.amount, mageProgress?.[bonus.elementType as ElementType]);
    }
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
  mageProgress?: Record<ElementType, MageProgress>,
  echo?: EchoState,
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
    dragons: [],
    aoeZones: [],
    lightningBolts: [],
  };

  // Only process if there are enemies alive
  if (!enemies.some((e) => e.health > 0)) return results;

  const globalSkills = getGlobalSkills(purchases);

  // Echoes of spells cast a moment ago, re-aimed now (they don't touch cooldowns).
  if (echo) {
    const due = echo.queue.filter((e) => !e.defenderId && currentTime >= e.at);
    echo.queue = echo.queue.filter((e) => e.defenderId || currentTime < e.at);
    for (const e of due) {
      const skill = allSkills.find((s) => s.id === e.skillId);
      if (skill?.onGlobalCast) castGlobalSkill(skill, enemies, purchases, elements, currentTime, results, mageProgress, true);
    }
  }

  for (const skill of globalSkills) {
    if (!isGlobalSkillReady(skill.id, globalCooldowns, currentTime)) continue;
    castGlobalSkill(skill, enemies, purchases, elements, currentTime, results, mageProgress, false);
    setGlobalCooldown(skill.id, globalCooldowns, purchases, currentTime);
    if (echo && currentTime < echo.until && isEchoable(skill.id)) {
      echo.queue.push({ skillId: skill.id, at: currentTime + SKILL_BASE_VALUES.EARTH_ECHO_DELAY_MS });
    }
  }

  return results;
};
