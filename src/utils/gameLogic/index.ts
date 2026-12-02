// Enemy functions
export {
  generateEnemyId,
  createEnemy,
  moveEnemies,
  removeDeadEnemies,
  removeEnemiesPastCastle,
  damageEnemy,
  damageCastle,
  handleEnemyDeath,
  processGuardianKill,
  checkEnemyKillAchievements,
  spawnSplitterChildren,
  updateVortexEffectsInGameLoop,
} from "./enemy";

// Defender functions
export { createDefender, canDefenderAttack, updateDefenders } from "./defender";

// Targeting functions
export { findNearestEnemy, findBestSplashEnemy } from "./targeting";

// Arrow functions
export {
  generateArrowId,
  createArrow,
  updateArrows,
  getArrowProgress,
  processArrowImpacts,
} from "./arrow";

// UI utility functions
export {
  generateFloatingTextId,
  createFloatingText,
  generateLevelUpAnimationId,
  createLevelUpAnimation,
  createDamageNumber,
} from "./uiUtils";

// Mutation functions
export { grantElementXP } from "./mutations";

export { processFlowers } from "./flower";

// Game state functions
export { handleCastleDestruction } from "./gameState";

// Global skills
export { processGlobalSkills } from "./globalSkills";

// Tornado
export { processTornados } from "./tornado";

// Snow Bank
export { processSnowBanks, getSnowBankYExtent, resetSnowBankTracking } from "./snowBank";
export { processSweeps, resetSweepTracking } from "./sweep";
export { processIceWalls } from "./iceWall";
export { processGolems } from "./golem";
export { processPhoenix } from "./phoenix";
export { processIceLens } from "./iceLens";
export { processFrozenDead, raiseFrozenDead } from "./frozenDead";
export { processDragons } from "./dragon";
export { processAirborne, airborneHeight } from "./updraft";
export { sweepFront, sweepLaneAt } from "./sweepFront";

// AOE Zones (blizzard, firestorm, etc.)
export { processAoeZones, resetAoeZoneTracking } from "./aoeZone";

// Land Mines
export { processLandMines } from "./landMine";

// Madness
export { processMadness } from "./madness";

// Power-up functions
export {
  getDamageMultiplier,
  getGoldMultiplier,
  getXPMultiplier,
  getAttackSpeedMultiplier,
  filterExpiredPowerUps,
  trySpawnPowerUp,
} from "./powerups";

