import type { SkillContext, AoeZoneData } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { createSplashEffect } from "../../utils/gameLogic/arrow";
import { calculateEnemyDensityScore } from "../../utils/gameLogic/targeting";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";

const MORTAR_RING_DURATION = 1000; // Targeting ring animation before impact
const MORTAR_STAGGER = 400; // Delay between each mortar
const MIN_MORTAR_X = GAME_DIMENSIONS.CASTLE_WIDTH + 20; // Don't land behind castle

export const earthMortarsGlobalCast = (context: SkillContext) => {
  const aliveEnemies = context.enemies.filter((e) => e.health > 0);
  if (aliveEnemies.length === 0) return;

  const element = context.elements["earth"];
  const baseDamage = element?.baseStats.damage || 15;
  const splashRadius = SKILL_BASE_VALUES.EARTH_MORTAR_SPLASH_RADIUS;
  const mortarCount = SKILL_BASE_VALUES.EARTH_MORTAR_COUNT;
  const hasSmartTargeting = (context.purchases["earth_smart_targeting"] || 0) > 0;
  const now = Date.now();

  // Pick targets
  const targets = [];
  const remaining = [...aliveEnemies];

  for (let i = 0; i < mortarCount && remaining.length > 0; i++) {
    let idx: number;
    if (hasSmartTargeting) {
      idx = 0;
      let bestScore = -1;
      for (let j = 0; j < remaining.length; j++) {
        const score = calculateEnemyDensityScore(remaining[j], remaining, splashRadius);
        if (score > bestScore) {
          bestScore = score;
          idx = j;
        }
      }
    } else {
      idx = Math.floor(Math.random() * remaining.length);
    }
    targets.push(remaining[idx]);
    remaining.splice(idx, 1);
  }

  // Create staggered targeting rings + delayed damage zones
  for (let i = 0; i < targets.length; i++) {
    const target = targets[i];
    const delay = i * MORTAR_STAGGER;
    const impactTime = delay + MORTAR_RING_DURATION / 2;
    // Predict where enemy will be at impact — enemies move left at speed px per 50ms tick
    const predictedX = Math.max(MIN_MORTAR_X, target.x - (target.speed * impactTime) / 50);
    const mx = predictedX + 10;
    const my = target.y + 15;

    // Targeting ring visual (plays immediately with stagger)
    context.splashEffects.push(
      createSplashEffect(mx, my, splashRadius, now + delay, {
        style: "mortar",
        duration: MORTAR_RING_DURATION,
      })
    );

    // Delayed AoeZone for damage — starts after ring completes, lasts 1 tick
    const mortarZone: AoeZoneData = {
      id: `mortar_${now}_${i}_${Math.random().toString(36).substr(2, 9)}`,
      x: mx,
      y: my,
      radius: splashRadius,
      startTime: now + delay + MORTAR_RING_DURATION / 2,
      duration: 150, // 3 ticks to ensure at least one lands
      slowEffect: 0,
      damagePerTick: baseDamage,
      elementType: "earth",
    };
    context.aoeZones.push(mortarZone);
  }
};
