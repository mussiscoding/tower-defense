import type { Enemy, SkillContext } from "../../types/GameState";
import { createSkillVisual } from "../../utils/gameLogic/arrow";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";
import { hurt } from "../../utils/gameLogic/damageLedger";

// Earth Splash onHit handler - applies splash damage to nearby enemies
export const earthSplashOnHit = (
  enemy: Enemy,
  damage: number,
  context: SkillContext
) => {
  const splashDamagePercent = SKILL_BASE_VALUES.EARTH_SPLASH_DAMAGE;
  const splashRadius = calculateSkillValue(
    SKILL_BASE_VALUES.EARTH_SPLASH_RADIUS,
    "earth_splash_area_upgrade",
    context.purchases,
  );

  // Find nearby enemies within splash radius
  const nearbyEnemies = context.enemies.filter((otherEnemy) => {
    if (otherEnemy.id === enemy.id) return false;

    const distance = Math.sqrt(
      Math.pow(otherEnemy.x - enemy.x, 2) + Math.pow(otherEnemy.y - enemy.y, 2)
    );
    return distance <= splashRadius;
  });

  // Apply splash damage to nearby enemies
  const splashDamage = Math.floor((damage * splashDamagePercent) / 100);
  nearbyEnemies.forEach((nearbyEnemy) => {
    hurt(nearbyEnemy, splashDamage, "earth_splash");
  });

  // Track splash hit count for achievements
  if (context.achievementEvents && nearbyEnemies.length > 0) {
    if (!context.achievementEvents.splashHitCounts) {
      context.achievementEvents.splashHitCounts = [];
    }
    context.achievementEvents.splashHitCounts.push(nearbyEnemies.length);
  }

  // Create splash effect for visual feedback
  const currentTime = Date.now();
  const skillVisual = createSkillVisual(
    enemy.x + 10, // Center of enemy (enemies are 20x30, so +10 for center)
    enemy.y + 15, // Center of enemy
    splashRadius,
    currentTime,
    { duration: SKILL_BASE_VALUES.EARTH_SPLASH_VISUAL_MS }
  );
  context.skillVisuals.push(skillVisual);
};
