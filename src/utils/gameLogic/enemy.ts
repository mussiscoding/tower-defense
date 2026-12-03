import { elementOfSource, recordDamage } from "./damageLedger";
import { isFinalGuardian } from "./waveGenerator";
import type { Enemy, EnemyType, GoldPopup, IceWallData } from "../../types/GameState";
import { blockAtIceWalls } from "./iceWall";
import type { GameState } from "../../types/GameStateSlices";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { tryUnlockAchievement } from "../achievementUtils";

export const generateEnemyId = (): string => {
  return `enemy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

interface CreateEnemyOptions {
  enemyType?: EnemyType;
  speed?: number;
}

export const createEnemy = (
  x: number,
  y: number,
  health: number,
  options?: CreateEnemyOptions
): Enemy => {
  return {
    id: generateEnemyId(),
    x,
    y,
    health,
    maxHealth: health,
    speed: options?.speed ?? 1,
    goldValue: Math.ceil(health / 2),
    enemyType: options?.enemyType ?? "skeleton",
  };
};

export const moveEnemies = (enemies: Enemy[], currentTime: number, iceWalls?: IceWallData[]): Enemy[] => {
  return enemies.map((enemy) => {
    // Maddened enemies move via processMadness, skip normal movement
    if (enemy.madness) return enemy;
    // Airborne enemies hang in the Updraft (processAirborne moves them)
    if (enemy.airborne) return enemy;
    // Rolled up in a Snowball (processSweeps carries them)
    if (enemy.carried) return enemy;

    let effectiveSpeed = enemy.speed;
    let vortexPullX = 0;
    let vortexPullY = 0;

    // Freeze and stun take priority over slow
    if ((enemy.freezeUntil && currentTime < enemy.freezeUntil) || (enemy.stunUntil && currentTime < enemy.stunUntil)) {
      effectiveSpeed = 0;
    } else if (
      enemy.slowEffect &&
      enemy.slowEndTime &&
      currentTime < enemy.slowEndTime
    ) {
      const slowMultiplier = 1 - enemy.slowEffect / 100;
      effectiveSpeed = enemy.speed * slowMultiplier;
    }

    // Apply vortex effect if active
    if (enemy.vortexEffect && currentTime < enemy.vortexEffect.endTime) {
      // Pulled towards the centre, never past it
      const { centerX, centerY, pullStrength } = enemy.vortexEffect;
      const dx = centerX - enemy.x;
      const dy = centerY - enemy.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0) {
        const step = Math.min(pullStrength, dist);
        vortexPullX = (dx / dist) * step;
        vortexPullY = (dy / dist) * step;
      }
    }

    // Calculate final position
    let newX = enemy.x - effectiveSpeed + vortexPullX;
    // Knocked back: shoved towards spawn instead of walking, but kept on the field
    if (enemy.knockback && currentTime < enemy.knockback.until) {
      newX = Math.max(enemy.x, Math.min(GAME_DIMENSIONS.WIDTH - 20, enemy.x + enemy.knockback.speed + vortexPullX));
    }
    newX = blockAtIceWalls(enemy.x, newX, iceWalls, currentTime);
    const newY = enemy.y + vortexPullY;

    return {
      ...enemy,
      x: newX,
      y: newY,
    };
  });
};

export const removeDeadEnemies = (enemies: Enemy[]): Enemy[] => {
  return enemies.filter((enemy) => enemy.health > 0);
};

export const removeEnemiesPastCastle = (enemies: Enemy[]): Enemy[] => {
  return enemies.filter((enemy) => enemy.x > GAME_DIMENSIONS.CASTLE_WIDTH); // Castle is at x=75
};

export const damageEnemy = (
  enemy: Enemy,
  damage: number,
  source: string,
): { enemy: Enemy; isDead: boolean } => {
  const newHealth = Math.max(0, enemy.health - damage);
  recordDamage(source, enemy.health - newHealth);
  return {
    enemy: { ...enemy, health: newHealth, lastHitBy: elementOfSource(source) ?? enemy.lastHitBy },
    isDead: newHealth <= 0,
  };
};

export const damageCastle = (
  enemies: Enemy[],
  currentCastleHealth: number
): { castleHealth: number; enemies: Enemy[]; castleDestroyed: boolean } => {
  const enemiesAtCastle = enemies.filter(
    (enemy) => enemy.x <= GAME_DIMENSIONS.CASTLE_WIDTH
  );
  const damage = enemiesAtCastle.reduce((sum, enemy) => sum + enemy.health, 0);
  const newCastleHealth = Math.max(0, currentCastleHealth - damage);
  const castleDestroyed = newCastleHealth <= 0;

  // Remove enemies that reached the castle (unless castle is destroyed, then remove all)
  const remainingEnemies = castleDestroyed
    ? []
    : enemies.filter((enemy) => enemy.x > GAME_DIMENSIONS.CASTLE_WIDTH);

  return {
    castleHealth: newCastleHealth,
    enemies: remainingEnemies,
    castleDestroyed,
  };
};

export const handleEnemyDeath = (
  enemy: Enemy,
  currentTime: number,
  goldMultiplier: number = 1
): { goldGained: number; goldPopups: GoldPopup[] } => {
  const goldGained = Math.floor(enemy.goldValue * goldMultiplier);
  const goldPopups = [
    {
      id: `gold_${currentTime}_${Math.random()}`,
      x: enemy.x,
      y: enemy.y,
      amount: goldGained,
      startTime: currentTime,
    },
  ];

  return { goldGained, goldPopups };
};

export const checkEnemyKillAchievements = (enemy: Enemy, state: GameState): void => {
  if (enemy.enemyType === "mounted_orc" || enemy.enemyType === "mounted_human") {
    tryUnlockAchievement("giant_killer", state);
  }
  if (enemy.enemyType === "bat") {
    tryUnlockAchievement("fast_killer", state);
  }
};

export const processGuardianKill = (enemy: Enemy, state: GameState): void => {
  if (enemy.enemyType !== "guardian" || !enemy.guardianMilestone) return;
  if (isFinalGuardian(enemy.guardianMilestone)) {
    if (!state.entities.finalWave.killed.includes(enemy.id)) state.entities.finalWave.killed.push(enemy.id);
    return;
  }
  if (!state.core.guardianMilestonesDefeated.includes(enemy.guardianMilestone)) {
    state.core.guardianMilestonesDefeated.push(enemy.guardianMilestone);
  }
  tryUnlockAchievement(`guardian_${enemy.guardianMilestone}`, state);
};

export const spawnSplitterChildren = (parent: Enemy): Enemy[] => {
  if (parent.enemyType !== "slime") return [];

  const childHealth = Math.max(1, Math.floor(parent.maxHealth / 2));
  const now = Date.now();
  return [-15, 15].map((yOffset) => ({
    ...createEnemy(parent.x, parent.y + yOffset, childHealth, {
      enemyType: "slime_child",
      speed: parent.speed,
    }),
    spawnAnimation: {
      originY: parent.y,
      startTime: now,
      duration: 300,
    },
  }));
};

// Helper function to update vortex effects and clean up expired ones
export const updateVortexEffectsInGameLoop = (
  enemies: Enemy[],
  currentTime: number
): Enemy[] => {
  return enemies.map((enemy) => {
    // If enemy has no vortex effect, return as is
    if (!enemy.vortexEffect) return enemy;

    // Check if vortex effect has expired
    if (currentTime >= enemy.vortexEffect.endTime) {
      // Remove expired vortex effect
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { vortexEffect, ...enemyWithoutVortex } = enemy;
      return enemyWithoutVortex;
    }

    // Vortex effect is still active, keep it
    return enemy;
  });
};
