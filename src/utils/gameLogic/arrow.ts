import type {
  Arrow,
  Enemy,
  Defender,
  GoldPopup,
  SkillVisual,
  ConeEffect,
  ElementData,
  MageProgress,
  DamageNumber,
  SkillContext,
  Skill,
  FlowerData,
} from "../../types/GameState";
import type { ActivePowerUp } from "../../types/GameStateSlices";
import type { ElementType } from "../../data/elements";
import { getDamageMultiplier, getXPMultiplier } from "./powerups";
import { getAllActiveSkills } from "../skillUtils";

export interface KilledEnemy {
  enemy: Enemy;
  elementType: ElementType;
  damage: number;
  isBounceKill?: boolean;
}

export interface AchievementEvents {
  criticalHitCount: number;
  splashHitCounts?: number[];
}
import { damageEnemy, handleEnemyDeath } from "./enemy";
import { grantElementXP } from "./mutations";
import { createDamageNumber } from "./uiUtils";
import { GAME_MECHANICS } from "../../constants/gameDimensions";

export const generateArrowId = (): string => {
  return `arrow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const generateSkillVisualId = (): string => {
  return `skillvis_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const createArrow = (
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  currentTime: number,
  elementType: ElementType,
  targetEnemyId?: string,
  onHitEffects?: Skill[]
): Arrow => {
  const distance = Math.sqrt(
    Math.pow(endX - startX, 2) + Math.pow(endY - startY, 2)
  );
  const duration = (distance / GAME_MECHANICS.ARROW_SPEED) * 1000;

  return {
    id: generateArrowId(),
    startX,
    startY,
    endX,
    endY,
    startTime: currentTime,
    duration,
    targetEnemyId,
    elementType,
    onHitEffects,
  };
};

export const updateArrows = (arrows: Arrow[], currentTime: number): Arrow[] => {
  return arrows.filter((arrow) => {
    const progress = getArrowProgress(arrow, currentTime);
    return progress < 1;
  });
};

export const getArrowProgress = (arrow: Arrow, currentTime: number): number => {
  const elapsed = currentTime - arrow.startTime;
  return Math.min(elapsed / arrow.duration, 1);
};

export const createSkillVisual = (
  centerX: number,
  centerY: number,
  radius: number,
  currentTime: number,
  options?: { style?: SkillVisual["style"]; duration?: number; width?: number; angle?: number; lane?: SkillVisual["lane"] }
): SkillVisual => {
  return {
    id: generateSkillVisualId(),
    centerX,
    centerY,
    radius,
    startTime: currentTime,
    duration: options?.duration ?? 300,
    style: options?.style,
    width: options?.width,
    angle: options?.angle,
    lane: options?.lane,
  };
};

export const processArrowImpacts = (
  arrows: Arrow[],
  enemies: Enemy[],
  currentTime: number,
  predictedArrowDamage: Map<string, number>,
  elements: Record<ElementType, ElementData>,
  purchases: Record<string, number>,
  activePowerUps: ActivePowerUp[] = [],
  goldMultiplier: number = 1,
  mageProgress?: Record<ElementType, MageProgress>,
  defenders?: Defender[],
): {
  arrows: Arrow[];
  enemies: Enemy[];
  goldGained: number;
  goldPopups: GoldPopup[];
  skillVisuals: SkillVisual[];
  predictedArrowDamage: Map<string, number>;
  elements: Record<ElementType, ElementData>;
  damageNumbers: DamageNumber[];
  coneEffects: ConeEffect[];
  killedEnemies: KilledEnemy[];
  achievementEvents: AchievementEvents;
  flowers: FlowerData[];
} => {
  const activeArrows: Arrow[] = [];
  let updatedEnemies = [...enemies];
  const newFlowers: FlowerData[] = [];
  let totalGoldGained = 0;
  const newGoldPopups: GoldPopup[] = [];
  const newSkillVisuals: SkillVisual[] = [];
  const newConeEffects: ConeEffect[] = [];
  const updatedPredictedArrowDamage = new Map(predictedArrowDamage);
  const updatedElements = {
    fire: { ...elements.fire },
    ice: { ...elements.ice },
    earth: { ...elements.earth },
    air: { ...elements.air },
  };
  const processedArrowIds = new Set<string>();
  const newDamageNumbers: DamageNumber[] = [];
  const killedEnemies: KilledEnemy[] = [];
  const collectedAchievementEvents: AchievementEvents = { criticalHitCount: 0 };
  const deathSkills = getAllActiveSkills(purchases).filter(
    (s) => s.onEnemyDeath
  );

  arrows.forEach((arrow) => {
    // Skip if this arrow has already been processed
    if (processedArrowIds.has(arrow.id)) {
      return;
    }

    const progress = getArrowProgress(arrow, currentTime);

    if (progress >= 1) {
      // Arrow has reached its target
      processedArrowIds.add(arrow.id); // Mark as processed
      let targetEnemy: Enemy | undefined;

      if (arrow.targetEnemyId) {
        // Use precise targeting if we have the target enemy ID
        targetEnemy = updatedEnemies.find(
          (enemy) => enemy.id === arrow.targetEnemyId
        );
      } else {
        // Fallback to proximity-based targeting
        targetEnemy = updatedEnemies.find((enemy) => {
          const distance = Math.sqrt(
            Math.pow(enemy.x + 20 - arrow.endX, 2) +
              Math.pow(enemy.y + 20 - arrow.endY, 2)
          );
          return distance < 30; // Within 30px of arrow end point
        });
      }

      if (targetEnemy) {
        // Get damage: use damageOverride for bounce arrows, otherwise element stats
        const element = updatedElements[arrow.elementType];
        const dmgMult = getDamageMultiplier(activePowerUps, currentTime, arrow.elementType);
        const damage = arrow.damageOverride ?? Math.floor((element?.baseStats.damage || 1) * dmgMult);
        const { enemy: damagedEnemy, isDead } = damageEnemy(
          targetEnemy,
          damage,
          arrow.source ?? `${arrow.elementType}_arrow`
        );

        // Grant XP to elements based on damage dealt (with element-aware power-up multiplier)
        if (element) {
          const xpMult = getXPMultiplier(activePowerUps, currentTime, arrow.elementType);
          grantElementXP(updatedElements, arrow.elementType, Math.floor(damage * xpMult), mageProgress?.[arrow.elementType]);
        }

        // Reduce predicted damage since this arrow has hit
        const currentPredictedDamage =
          updatedPredictedArrowDamage.get(targetEnemy.id) || 0;
        const newPredictedDamage = Math.max(0, currentPredictedDamage - damage);

        // Update predicted damage
        if (newPredictedDamage === 0) {
          updatedPredictedArrowDamage.delete(targetEnemy.id);
        } else {
          updatedPredictedArrowDamage.set(targetEnemy.id, newPredictedDamage);
        }

        // Execute onHit effects from attached skills
        const finalEnemy = damagedEnemy;
        if (arrow.onHitEffects && arrow.onHitEffects.length > 0) {
          const skillContext: SkillContext = {
            purchases,
            elements: updatedElements,
            enemies: updatedEnemies,
            arrows: activeArrows,
            skillVisuals: [],
            bonusDamage: [],
            vortexes: [],
            tornados: [],
            snowBanks: [],
            aoeZones: [],
            landMines: [],
            flowers: newFlowers,
            predictedArrowDamage: updatedPredictedArrowDamage,
            damageNumbers: newDamageNumbers,
            coneEffects: newConeEffects,
            lightningBolts: [],
            achievementEvents: collectedAchievementEvents,
            sourceArrowBounceCount: arrow.bounceCount,
            sourceDefenderId: arrow.sourceDefenderId,
            defenders,
          };

          // Execute all onHit effects
          arrow.onHitEffects.forEach((skill) => {
            if (skill.onHit) {
              skill.onHit(finalEnemy, damage, skillContext);
            }
          });

          newSkillVisuals.push(...skillContext.skillVisuals);

          // Create damage numbers for bonus damage from skills
          skillContext.bonusDamage.forEach((bonus) => {
            const bonusDamageNumber = createDamageNumber(
              bonus.amount,
              bonus.x,
              bonus.y,
              bonus.elementType,
              currentTime,
              true
            );
            newDamageNumbers.push(bonusDamageNumber);
          });

          // Create damage number for base damage (only if no bonus damage)
          if (damage > 1 && !skillContext.bonusDamage.length) {
            const damageNumber = createDamageNumber(
              damage,
              targetEnemy.x + 20, // Center of enemy
              targetEnemy.y - 10, // Above enemy
              arrow.elementType,
              currentTime,
              false
            );
            newDamageNumbers.push(damageNumber);
          }
        } else {
          // No onHit effects, create base damage number
          if (damage > 1) {
            const damageNumber = createDamageNumber(
              damage,
              targetEnemy.x + 20, // Center of enemy
              targetEnemy.y - 10, // Above enemy
              arrow.elementType,
              currentTime,
              false
            );
            newDamageNumbers.push(damageNumber);
          }
        }

        updatedEnemies = updatedEnemies.map((enemy) =>
          enemy.id === targetEnemy.id ? finalEnemy : enemy
        );

        if (isDead) {
          // Capture killed enemy info before filtering
          killedEnemies.push({
            enemy: targetEnemy,
            elementType: arrow.elementType,
            damage,
            isBounceKill: arrow.damageOverride !== undefined,
          });

          // Fire onEnemyDeath skill handlers
          if (deathSkills.length > 0) {
            const deathContext: SkillContext = {
              purchases,
              elements: updatedElements,
              enemies: updatedEnemies,
              arrows: activeArrows,
              skillVisuals: newSkillVisuals,
              bonusDamage: [],
              vortexes: [],
              tornados: [],
              snowBanks: [],
              aoeZones: [],
              landMines: [],
              flowers: newFlowers,
              predictedArrowDamage: updatedPredictedArrowDamage,
              damageNumbers: newDamageNumbers,
              coneEffects: newConeEffects,
              lightningBolts: [],
              achievementEvents: collectedAchievementEvents,
            };
            deathSkills.forEach((skill) => {
              skill.onEnemyDeath!(finalEnemy, deathContext);
            });
          }

          updatedEnemies = updatedEnemies.filter(
            (enemy) => enemy.id !== targetEnemy.id
          );
          // Remove predicted damage for dead enemies
          updatedPredictedArrowDamage.delete(targetEnemy.id);
          const { goldGained, goldPopups: deathPopups } = handleEnemyDeath(
            targetEnemy,
            currentTime,
            goldMultiplier
          );
          totalGoldGained += goldGained;
          newGoldPopups.push(...deathPopups);
        }
      } else {
        // Arrow missed - reduce predicted damage for the target if we have one
        if (arrow.targetEnemyId) {
          const currentPredictedDamage =
            updatedPredictedArrowDamage.get(arrow.targetEnemyId) || 0;
          // Get damage from the element's current stats
          const element = updatedElements[arrow.elementType];
          const damage = element?.baseStats.damage || 1;
          const newPredictedDamage = Math.max(
            0,
            currentPredictedDamage - damage
          );
          if (newPredictedDamage === 0) {
            updatedPredictedArrowDamage.delete(arrow.targetEnemyId);
          } else {
            updatedPredictedArrowDamage.set(
              arrow.targetEnemyId,
              newPredictedDamage
            );
          }
        }
      }
    } else {
      // Arrow still in flight, keep it active
      activeArrows.push(arrow);
    }
  });

  return {
    arrows: activeArrows,
    enemies: updatedEnemies,
    goldGained: totalGoldGained,
    goldPopups: newGoldPopups,
    skillVisuals: newSkillVisuals,
    predictedArrowDamage: updatedPredictedArrowDamage,
    elements: updatedElements,
    damageNumbers: newDamageNumbers,
    coneEffects: newConeEffects,
    killedEnemies,
    achievementEvents: collectedAchievementEvents,
    flowers: newFlowers,
  };
};
