import type {
  Defender,
  Enemy,
  Arrow,
  SkillContext,
  VortexData,
  SplashEffect,
  DamageNumber,
  LandMineData,
} from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import { getDefenderData } from "../../data/defenders";
import { createArrow } from "./arrow";

import type { ElementData } from "../../types/GameState";
import { calculateAnimationFrame } from "./animationUtils";
import { ANIMATION_CONFIG } from "../../assets/mages/mage-sprites";
import {
  getBestActiveSkill,
  setSkillCooldown,
  getActiveSkillsForElement,
} from "../skillUtils";
import { calculatePredictedEnemyPosition, createDamageNumber } from "./uiUtils";
import { findNearestEnemy, findBestSplashEnemy } from "./targeting";
import { SKILL_BASE_VALUES } from "../../data/allSkills";
import { calculateSkillValue } from "../skills";

export const createDefender = (
  x: number,
  y: number,
  defenderType: ElementType
): Defender => {
  const data = getDefenderData(defenderType);
  if (!data) {
    throw new Error(`Unknown defender type: ${defenderType}`);
  }

  return {
    id: `defender_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    type: defenderType,
    x,
    y,
    damage: data.damage,
    attackSpeed: data.attackSpeed,
    range: data.range,
    lastAttack: 0,
    level: 1,
    cost: data.cost,
    attackCount: 0,
  };
};

export const canDefenderAttack = (
  defender: Defender,
  currentTime: number,
  attackSpeedMultiplier: number = 1
): boolean => {
  return currentTime - defender.lastAttack > 1000 / (defender.attackSpeed * attackSpeedMultiplier);
};

export const updateDefenders = (
  defenders: Defender[],
  enemies: Enemy[],
  currentTime: number,
  predictedArrowDamage: Map<string, number>,
  purchases: Record<string, number> = {},
  elements: Record<string, ElementData> = {},
  attackSpeedMultiplier: number = 1
): {
  defenders: Defender[];
  enemies: Enemy[];
  arrows: Arrow[];
  predictedArrowDamage: Map<string, number>;
  vortexes: VortexData[];
  splashEffects: SplashEffect[];
  damageNumbers: DamageNumber[];
  landMines: LandMineData[];
} => {
  const currentEnemies = [...enemies];
  const newArrows: Arrow[] = [];
  const updatedPredictedArrowDamage = new Map(predictedArrowDamage);
  const newVortexes: VortexData[] = [];
  const newSplashEffects: SplashEffect[] = [];
  const newDamageNumbers: DamageNumber[] = [];
  const newLandMines: LandMineData[] = [];

  const updatedDefenders = defenders.map((defender) => {
    // Calculate animation frame for all defenders
    const frame = calculateAnimationFrame(defender, currentTime);

    if (!canDefenderAttack(defender, currentTime, attackSpeedMultiplier)) {
      return {
        ...defender,
        currentAnimationFrame: frame,
      };
    }

    // Use Earth-specific targeting for Earth defenders only if they have the Smart Targeting skill
    const target =
      defender.type === "earth" && (purchases["earth_smart_targeting"] || 0) > 0
        ? findBestSplashEnemy(
            defender,
            currentEnemies,
            updatedPredictedArrowDamage,
            calculateSkillValue(
              SKILL_BASE_VALUES.EARTH_SPLASH_RADIUS,
              "earth_splash_radius_upgrade",
              purchases
            )
          )
        : findNearestEnemy(
            defender,
            currentEnemies,
            updatedPredictedArrowDamage
          );
    // If the defender was idle (cooldown expired long ago), start the wind-up
    // animation instead of attacking instantly. Set lastAttack so the cooldown
    // expires after the wind-up plays, then the next tick will fire normally.
    const attackCooldown = 1000 / (defender.attackSpeed * attackSpeedMultiplier);
    const timeSinceLastAttack = currentTime - defender.lastAttack;
    const postAttackWindow =
      ANIMATION_CONFIG.FRAME_DURATION *
      (ANIMATION_CONFIG.POST_ATTACK_FRAMES + 1);

    if (!target) {
      // No enemies in range — check for onIdle skills (e.g. land mines)
      const idleSkill = getActiveSkillsForElement(
        defender.type,
        purchases,
        "active"
      ).find((skill) => skill.onIdle && !skill.global);

      if (!idleSkill) {
        return {
          ...defender,
          currentAnimationFrame: frame,
        };
      }

      // Play wind-up animation before planting (same as normal attack)
      if (timeSinceLastAttack > attackCooldown + postAttackWindow) {
        const windUpDuration = Math.min(
          ANIMATION_CONFIG.FRAME_DURATION * ANIMATION_CONFIG.PRE_ATTACK_FRAMES,
          attackCooldown
        );
        const adjustedLastAttack = currentTime - (attackCooldown - windUpDuration);
        const windUpFrame = calculateAnimationFrame(
          { ...defender, lastAttack: adjustedLastAttack },
          currentTime
        );
        return {
          ...defender,
          lastAttack: adjustedLastAttack,
          currentAnimationFrame: windUpFrame,
        };
      }

      // Wind-up done (or wasn't needed) — fire the onIdle handler
      const idleContext: SkillContext = {
        purchases,
        elements,
        enemies: currentEnemies,
        arrows: newArrows,
        splashEffects: [],
        bonusDamage: [],
        vortexes: [],
        tornados: [],
        snowBanks: [],
        aoeZones: [],
        landMines: newLandMines,
        predictedArrowDamage: updatedPredictedArrowDamage,
        damageNumbers: [],
        coneEffects: [],
      };
      idleSkill.onIdle!(defender, idleContext);

      return {
        ...defender,
        lastAttack: currentTime,
        currentAnimationFrame: frame,
      };
    }

    if (timeSinceLastAttack > attackCooldown + postAttackWindow) {
      const windUpDuration = Math.min(
        ANIMATION_CONFIG.FRAME_DURATION * ANIMATION_CONFIG.PRE_ATTACK_FRAMES,
        attackCooldown
      );
      const adjustedLastAttack = currentTime - (attackCooldown - windUpDuration);
      const windUpFrame = calculateAnimationFrame(
        { ...defender, lastAttack: adjustedLastAttack },
        currentTime
      );
      return {
        ...defender,
        lastAttack: adjustedLastAttack,
        currentAnimationFrame: windUpFrame,
      };
    }

    // Calculate current damage based on element level
    const element = elements[defender.type];
    const currentDamage = element?.baseStats.damage || defender.damage;

    // Create a minimal context for skills to access
    const skillContext: SkillContext = {
      purchases,
      elements,
      enemies: currentEnemies,
      arrows: newArrows,
      splashEffects: [],
      bonusDamage: [],
      vortexes: [],
      tornados: [],
      snowBanks: [],
      aoeZones: [],
      landMines: newLandMines,
      predictedArrowDamage: updatedPredictedArrowDamage,
      damageNumbers: [],
      coneEffects: [],
    };

    // Check for available active skills first (highest priority)
    const activeSkill = getBestActiveSkill(
      defender,
      purchases,
      currentTime,
      skillContext
    );

    if (activeSkill) {
      // Use active skill instead of normal attack
      console.log(
        `🎯 ${defender.type} using active skill: ${activeSkill.name}`
      );

      // Execute the active skill
      if (activeSkill.onAttack) {
        activeSkill.onAttack(defender, target, skillContext);

        // Collect effects created by the skill
        if (skillContext.vortexes && skillContext.vortexes.length > 0) {
          newVortexes.push(...skillContext.vortexes);
        }
        newSplashEffects.push(...skillContext.splashEffects);
        skillContext.splashEffects = [];
        for (const bonus of skillContext.bonusDamage) {
          newDamageNumbers.push(
            createDamageNumber(bonus.amount, bonus.x, bonus.y, bonus.elementType, currentTime)
          );
        }
        skillContext.bonusDamage = [];

        // Set cooldown for this skill
        if (activeSkill.cooldown) {
          setSkillCooldown(defender, activeSkill.id, purchases, currentTime);
        }
      }
    } else {
      // Normal attack with attack modifiers
      // Update predicted damage for this target
      const currentPredictedDamage =
        updatedPredictedArrowDamage.get(target.id) || 0;
      const newPredictedDamage = currentPredictedDamage + currentDamage;
      updatedPredictedArrowDamage.set(target.id, newPredictedDamage);

      // Calculate where the enemy will be when the arrow arrives
      const predictedPosition = calculatePredictedEnemyPosition(
        defender,
        target
      );

      // Get attack modifier skills for this defender
      const hitModifierSkills = getActiveSkillsForElement(
        defender.type,
        purchases,
        "attack_modifier"
      );
      const onHitEffects = hitModifierSkills.filter((skill) => skill.onHit);

      // Create arrow projectile with predicted target position and attached effects
      const arrow = createArrow(
        defender.x + 20, // Center of defender (defenders are still 40x40)
        defender.y + 20,
        predictedPosition.x,
        predictedPosition.y,
        currentTime,
        defender.type, // Element type of the defender
        target.id, // Store the target enemy ID for precise targeting
        onHitEffects // Attach skill effects to the arrow
      );

      newArrows.push(arrow);
    }

    return {
      ...defender,
      lastAttack: currentTime,
      currentAnimationFrame: frame,
      // Increment attack counter on normal earth attacks (for skills like fissure)
      attackCount: !activeSkill && defender.type === "earth"
        ? (defender.attackCount || 0) + 1
        : defender.attackCount,
    };
  });

  return {
    defenders: updatedDefenders,
    enemies: currentEnemies,
    arrows: newArrows,
    predictedArrowDamage: updatedPredictedArrowDamage,
    vortexes: newVortexes,
    splashEffects: newSplashEffects,
    damageNumbers: newDamageNumbers,
    landMines: newLandMines,
  };
};
