import type {
  Enemy as EnemyType,
  Arrow as ArrowType,
  LevelUpAnimation,
  FloatingText as FloatingTextType,
} from "../types/GameState";
import type { GameState } from "../types/GameStateSlices";
import type { ElementType } from "../data/elements";
import { useEffect, useRef, useCallback } from "react";
import Enemy from "./Enemy";
import Castle from "./Castle";
import CastleRebuildLayer from "./CastleRebuildLayer";
import { isRebuilding, magesFallen } from "../utils/castleRebuild";
import Defender from "./Defender";
import ProjectileLayer from "./ProjectileLayer";
import GoldPopup from "./GoldPopup";
import XpPopup from "./XpPopup";
import SkillVisualComponent from "./SkillVisual";
import LevelUpAnimationComponent from "./LevelUpAnimation";
import FloatingText from "./FloatingText";
import UpgradeBurst from "./UpgradeBurst";
import DamageNumber from "./DamageNumber";
import VortexEffect from "./VortexEffect";
import TornadoEffect from "./TornadoEffect";
import SnowBankEffect from "./SnowBankEffect";
import LandMineEffect from "./LandMineEffect";
import FlowerEffect from "./FlowerEffect";
import LightningBoltEffect from "./LightningBoltEffect";
import ConeEffectComponent from "./ConeEffect";
import MergeAnimationComponent from "./MergeAnimation";
import FatalBondsEffect from "./FatalBondsEffect";
import IceWallLayer from "./IceWallLayer";
import GolemLayer from "./GolemLayer";
import PhoenixLayer from "./PhoenixLayer";
import DragonLayer from "./DragonLayer";
import EchoLayer from "./EchoLayer";
import IceLensLayer from "./IceLensLayer";
import SnowballCargoLayer from "./SnowballCargoLayer";
import FrozenDeadLayer from "./FrozenDeadLayer";
import BalancePanel from "./BalancePanel";
import EnemyStatusLayer from "./EnemyStatusLayer";
import { createLevelUpAnimation, createFloatingText, createDamageNumber, grantElementXP } from "../utils/gameLogic";
import {
  createEnemy,
  moveEnemies,
  removeDeadEnemies,
  damageEnemy,
  damageCastle,
  spawnSplitterChildren,
  updateDefenders,
  processGlobalSkills,
  processTornados,
  processSnowBanks,
  resetSnowBankTracking,
  processSweeps,
  resetSweepTracking,
  processIceWalls,
  processGolems,
  processPhoenix,
  processDragons,
  processAirborne,
  processAoeZones,
  resetAoeZoneTracking,
  processLandMines,
  processFlowers,
  processMadness,
  processArrowImpacts,
  processIceLens,
  processFrozenDead,
  raiseFrozenDead,
  handleEnemyDeath,
  processGuardianKill,
  checkEnemyKillAchievements,
  updateVortexEffectsInGameLoop,
  getDamageMultiplier,
  getGoldMultiplier,
  getAttackSpeedMultiplier,
  filterExpiredPowerUps,
  trySpawnPowerUp,
} from "../utils/gameLogic";
import { hurt } from "../utils/gameLogic/damageLedger";
import { trackBalance } from "../utils/gameLogic/balanceLog";
import { processFinalLevel } from "../utils/gameLogic/finalLevel";
import { getPowerUpDef, getGoldDropAmount, getXpDropAmount } from "../data/powerups";
import SpawnedPowerUpComponent from "./SpawnedPowerUp";
import { generateWave, getDebutWaveConfig } from "../utils/gameLogic/waveGenerator";
import {
  GAME_TIMING,
  createInitialGameLoopMeta,
  type GameLoopMeta,
} from "../constants/gameTiming";
import { saveGame } from "../utils/saveSystem";
import { tryUnlockAchievement, checkStateAchievements } from "../utils/achievementUtils";
import { getAllActiveSkills } from "../utils/skillUtils";
import { snapshotBondedHealth, processFatalBonds, resetFatalBondsTracking } from "../utils/gameLogic/fatalBonds";
import { calculateSkillValue } from "../utils/skills";
import { SKILL_BASE_VALUES } from "../data/allSkills";
import AchievementPopup from "./AchievementPopup";
import "./GameArea.css";
import { MAGE_FEET } from "../constants/mageLayout";

interface GameAreaProps {
  stateRef: React.MutableRefObject<GameState>;
  triggerRender: () => void;
  onMageClick?: (element: ElementType) => void;
}

const GameArea: React.FC<GameAreaProps> = ({ stateRef, triggerRender, onMageClick }) => {
  const gameAreaRef = useRef<HTMLDivElement>(null);
  const metaRef = useRef<GameLoopMeta>(createInitialGameLoopMeta());

  // Single unified game loop
  useEffect(() => {
    if (stateRef.current.core.isPaused) return;

    const gameLoop = setInterval(() => {
      const state = stateRef.current;
      const meta = metaRef.current;
      const now = Date.now();

      // The castle is falling and being rebuilt: everything holds still while it plays.
      if (state.entities.castleRebuild) {
        if (isRebuilding(state.entities.castleRebuild, now)) {
          triggerRender();
          return;
        }
        state.entities.castleRebuild = undefined;
      }

      meta.tickCount++;

      // POWER-UP MULTIPLIERS (compute once per tick; element-specific ones computed inside arrow processing)
      const goldMultiplier = getGoldMultiplier(state.core.activePowerUps, now);
      let attackSpeedMultiplier = getAttackSpeedMultiplier(state.core.activePowerUps, now);

      // Apply air Double Attack Speed buff if active
      if (state.entities.attackSpeedBuff && now < state.entities.attackSpeedBuff.startTime + state.entities.attackSpeedBuff.duration) {
        attackSpeedMultiplier *= state.entities.attackSpeedBuff.multiplier;
      } else if (state.entities.attackSpeedBuff) {
        state.entities.attackSpeedBuff = undefined;
      }

      // POWER-UP EXPIRY
      state.core.activePowerUps = filterExpiredPowerUps(state.core.activePowerUps, now);
      if (state.entities.spawnedPowerUp && now > state.entities.spawnedPowerUp.despawnTime) {
        state.entities.spawnedPowerUp = null;
      }

      // POWER-UP SPAWN
      if (!state.entities.spawnedPowerUp) {
        const spawned = trySpawnPowerUp(meta, now);
        if (spawned) state.entities.spawnedPowerUp = spawned;
      }

      // 1. TIME UPDATE (every second)
      if (
        meta.tickCount - meta.lastTimeUpdateTick >=
        GAME_TIMING.TIME_SURVIVED_TICKS
      ) {
        state.core.timeSurvived++;
        meta.lastTimeUpdateTick = meta.tickCount;
      }

      // 2. WAVE SPAWNING (every 3 seconds)
      if (
        meta.tickCount - meta.lastWaveSpawnTick >=
        GAME_TIMING.WAVE_SPAWN_TICKS
      ) {
        if (gameAreaRef.current) {
          const rect = gameAreaRef.current.getBoundingClientRect();
          const level = state.core.difficultyLevel;
          const debut = getDebutWaveConfig(level);
          const timesFired = state.core.debutWavesTriggered[level] ?? 0;
          const isDebut = !!debut && timesFired < debut.waveCount;
          if (isDebut) {
            state.core.debutWavesTriggered[level] = timesFired + 1;
          }
          const wave = generateWave(level, { isDebut });

          // Add enemies with staggered spawn times
          wave.waveEnemies.forEach((waveEnemy) => {
            const spawnDelay = Math.random() * 3000;
            const spawnX = rect.width;
            const spawnY = Math.random() * (rect.height - 200) + 100;
            const newEnemy = createEnemy(spawnX, spawnY, waveEnemy.health, {
              enemyType: waveEnemy.enemyType,
              speed: waveEnemy.speed,
            });
            newEnemy.spawnTime = now + spawnDelay;
            state.entities.pendingEnemies.push(newEnemy);
          });
        }
        meta.lastWaveSpawnTick = meta.tickCount;
      }

      // 3. PROCESS PENDING ENEMY SPAWNS
      const readyToSpawn = state.entities.pendingEnemies.filter(
        (e) => e.spawnTime && now >= e.spawnTime
      );
      if (readyToSpawn.length > 0) {
        state.entities.enemies.push(...readyToSpawn);
        state.entities.pendingEnemies = state.entities.pendingEnemies.filter(
          (e) => !e.spawnTime || now < e.spawnTime
        );
      }

      // 3b. LEVEL 100: the final set of guardians (spawns, respawns on a leak, detects the win)
      processFinalLevel(state, now);

      // 4. UPDATE VORTEX EFFECTS (clean up expired ones)
      const enemiesWithUpdatedVortexes = updateVortexEffectsInGameLoop(
        state.entities.enemies,
        now
      );

      // 5. MOVE ENEMIES (including vortex pull effects)
      // Mirror Image copies leave when their time's up
      if (state.entities.defenders.some((d) => d.mirror && now >= d.mirror.until)) {
        state.entities.defenders = state.entities.defenders.filter((d) => !d.mirror || now < d.mirror.until);
      }

      const movedEnemies = moveEnemies(enemiesWithUpdatedVortexes, now, state.entities.iceWalls);

      // Snapshot bonded enemy health before any damage this tick (for Fatal Bonds)
      const bondHealthSnapshot = snapshotBondedHealth(movedEnemies);

      // 6. DEFENDER ATTACKS
      const {
        defenders: updatedDefenders,
        enemies: enemiesAfterDefenderAttacks,
        arrows: newArrows,
        predictedArrowDamage: updatedPredictedArrowDamage,
        vortexes: newVortexes,
        skillVisuals: defenderSkillVisuals,
        damageNumbers: defenderDamageNumbers,
        landMines: updatedLandMines,
      } = updateDefenders(
        state.entities.defenders,
        movedEnemies,
        now,
        state.tracking.predictedArrowDamage,
        state.core.purchases,
        state.core.elements,
        attackSpeedMultiplier,
        state.entities.landMines,
        state.entities.echo
      );

      state.entities.defenders = updatedDefenders;
      state.tracking.predictedArrowDamage = updatedPredictedArrowDamage;
      state.visuals.skillVisuals.push(...defenderSkillVisuals);
      state.visuals.damageNumbers.push(...defenderDamageNumbers);
      state.entities.landMines = updatedLandMines;

      // 6b. GLOBAL SKILLS (earthquake, lightning bolt, vortex)
      const globalResults = processGlobalSkills(
        enemiesAfterDefenderAttacks,
        state.core.purchases,
        state.core.elements,
        state.tracking.globalSkillCooldowns,
        now,
        state.core.mageProgress,
        state.entities.echo
      );
      state.visuals.skillVisuals.push(...globalResults.skillVisuals);
      state.visuals.damageNumbers.push(...globalResults.damageNumbers);
      state.entities.vortexes.push(...globalResults.vortexes);
      state.entities.tornados.push(...globalResults.tornados);
      state.entities.snowBanks.push(...globalResults.snowBanks);
      state.entities.sweeps.push(...globalResults.sweeps);
      state.entities.iceWalls.push(...globalResults.iceWalls);
      state.entities.golems.push(...globalResults.golems);
      state.entities.dragons.push(...globalResults.dragons);
      // Mirror Image copies split off the air mage (only if there is one, and no copies are up already)
      if (
        globalResults.mirrorImages.length > 0 &&
        state.entities.defenders.some((d) => d.type === "air" && !d.mirror) &&
        !state.entities.defenders.some((d) => d.mirror)
      ) {
        state.entities.defenders = [...state.entities.defenders, ...globalResults.mirrorImages];
      }
      state.entities.aoeZones.push(...globalResults.aoeZones);
      state.visuals.lightningBolts.push(...globalResults.lightningBolts);
      if (globalResults.iceLensUntil) {
        if (now >= state.entities.iceLens.until) state.entities.iceLens.from = now;
        state.entities.iceLens.until = globalResults.iceLensUntil;
      }
      if (globalResults.echoUntil) {
        state.entities.echo.from = now;
        state.entities.echo.until = globalResults.echoUntil;
      }
      if (globalResults.attackSpeedBuff) {
        state.entities.attackSpeedBuff = globalResults.attackSpeedBuff;
      }

      // 6c. PROCESS TORNADOS (movement, damage, batched damage numbers)
      const tornadoResults = processTornados(
        state.entities.tornados,
        enemiesAfterDefenderAttacks,
        state.core.elements,
        now,
        state.core.mageProgress
      );
      state.entities.tornados = tornadoResults.activeTornados;
      state.visuals.damageNumbers.push(...tornadoResults.damageNumbers);

      // 6d. PROCESS SNOW BANKS (slow + damage enemies inside)
      const snowBankResults = processSnowBanks(
        state.entities.snowBanks,
        enemiesAfterDefenderAttacks,
        state.core.elements,
        now,
        state.core.mageProgress
      );
      state.entities.snowBanks = snowBankResults.activeSnowBanks;
      state.visuals.damageNumbers.push(...snowBankResults.damageNumbers);

      // 6d2. PROCESS SWEEPS (Gust, Rolling Boulder, Snowball, Phoenix: a front crossing the field)
      const sweepResults = processSweeps(
        state.entities.sweeps,
        enemiesAfterDefenderAttacks,
        state.core.elements,
        now,
        state.core.mageProgress
      );
      state.entities.sweeps = sweepResults.activeSweeps;
      state.visuals.damageNumbers.push(...sweepResults.damageNumbers);

      // 6d3. PROCESS ICE WALLS (wear down, shatter on the crowd behind)
      const iceWallResults = processIceWalls(
        state.entities.iceWalls,
        enemiesAfterDefenderAttacks,
        state.core.elements,
        now,
        state.core.mageProgress
      );
      state.entities.iceWalls = iceWallResults.activeWalls;
      state.visuals.damageNumbers.push(...iceWallResults.damageNumbers);

      // 6d4. PROCESS GOLEMS (walk to the nearest enemy and punch it)
      const golemResults = processGolems(
        state.entities.golems,
        enemiesAfterDefenderAttacks,
        state.core.elements,
        now,
        state.core.mageProgress
      );
      state.entities.golems = golemResults.activeGolems;
      state.visuals.damageNumbers.push(...golemResults.damageNumbers);

      // 6d4b. FROZEN DEAD (thralls walk back and punch what's in their way)
      const thrallResults = processFrozenDead(
        state.entities.frozenDead,
        enemiesAfterDefenderAttacks,
        state.core.elements,
        now,
        state.core.mageProgress
      );
      state.entities.frozenDead = thrallResults.thralls;
      state.visuals.damageNumbers.push(...thrallResults.damageNumbers);

      // 6d5. PROCESS DRAGONS (one pass across the field, breathing on enemies in reach)
      const dragonResults = processDragons(
        state.entities.dragons,
        enemiesAfterDefenderAttacks,
        state.core.elements,
        now,
        state.core.mageProgress
      );
      state.entities.dragons = dragonResults.activeDragons;
      state.visuals.damageNumbers.push(...dragonResults.damageNumbers);

      // 6d6. AIRBORNE (Updraft: drawn into the whirl, then slammed down)
      state.visuals.damageNumbers.push(
        ...processAirborne(enemiesAfterDefenderAttacks, state.core.elements, now, state.core.mageProgress)
      );

      // 6e. PROCESS AOE ZONES (blizzard, firestorm — slow + damage enemies in radius)
      const aoeZoneResults = processAoeZones(
        state.entities.aoeZones,
        enemiesAfterDefenderAttacks,
        state.core.elements,
        now,
        state.core.mageProgress
      );
      state.entities.aoeZones = aoeZoneResults.activeZones;
      state.visuals.damageNumbers.push(...aoeZoneResults.damageNumbers);

      // 6f. PROCESS LAND MINES (contact detonation, splash damage)
      const landMineResults = processLandMines(
        state.entities.landMines,
        enemiesAfterDefenderAttacks,
        state.core.elements,
        now,
        state.core.mageProgress
      );
      state.entities.landMines = landMineResults.activeMines;
      state.visuals.damageNumbers.push(...landMineResults.damageNumbers);

      // 6g. PROCESS MADNESS (maddened enemies charge into targets)
      const madnessResults = processMadness(
        enemiesAfterDefenderAttacks,
        state.core.elements,
        now,
        state.core.mageProgress,
        goldMultiplier
      );
      state.visuals.damageNumbers.push(...madnessResults.damageNumbers);
      state.core.gold += madnessResults.goldGained;
      state.visuals.goldPopups.push(...madnessResults.goldPopups);

      // Capture previous element levels before arrow processing
      const previousElementLevels = {
        fire: state.core.elements.fire?.level || 1,
        ice: state.core.elements.ice?.level || 1,
        earth: state.core.elements.earth?.level || 1,
        air: state.core.elements.air?.level || 1,
      };

      // 7. PROCESS ARROW IMPACTS
      const {
        arrows: activeArrows,
        enemies: enemiesAfterArrowImpacts,
        goldGained,
        goldPopups: newGoldPopups,
        skillVisuals: newSkillVisuals,
        damageNumbers: newDamageNumbers,
        coneEffects: arrowConeEffects,
        predictedArrowDamage: finalPredictedArrowDamage,
        elements: updatedElements,
        killedEnemies,
        achievementEvents,
        flowers: newFlowersFromDeaths,
      } = processArrowImpacts(
        processIceLens(
          [...state.entities.arrows, ...newArrows],
          enemiesAfterDefenderAttacks,
          state.entities.iceLens,
          updatedPredictedArrowDamage,
          state.core.elements,
          state.core.purchases,
          now,
        ),
        enemiesAfterDefenderAttacks,
        now,
        updatedPredictedArrowDamage,
        state.core.elements,
        state.core.purchases,
        state.core.activePowerUps,
        goldMultiplier,
        state.core.mageProgress,
        state.entities.defenders
      );

      // 8. CHECK FOR LEVEL-UPS
      const newLevelUpAnimations: LevelUpAnimation[] = [];
      const newFloatingTexts: FloatingTextType[] = [];
      const elementTypes: ElementType[] = ["fire", "ice", "earth", "air"];

      elementTypes.forEach((elementType) => {
        const prevLevel = previousElementLevels[elementType];
        const updatedElement = updatedElements[elementType];
        const newLevel = updatedElement?.level || 1;

        if (newLevel > prevLevel) {
          const defendersOfType = updatedDefenders.filter(
            (defender) => defender.type === elementType
          );

          defendersOfType.forEach((defender) => {
            newLevelUpAnimations.push(
              createLevelUpAnimation(
                elementType,
                defender.x + MAGE_FEET.x,
                defender.y + MAGE_FEET.y,
                now
              )
            );
            newFloatingTexts.push(
              createFloatingText(
                "Level up!",
                defender.x + 20,
                defender.y - 10,
                elementType,
                now
              )
            );
          });
        }
      });

      // 10b. TRACK ARROW KILLS + ACHIEVEMENTS + SPLITTER CHILDREN
      const arrowSlimeChildren: EnemyType[] = [];
      state.core.totalEnemiesKilled += killedEnemies.length;
      state.core.totalGoldEarned += goldGained;
      killedEnemies.forEach(({ enemy, damage, isBounceKill }) => {
        checkEnemyKillAchievements(enemy, state);
        if (isBounceKill) tryUnlockAchievement("chain_kill", state);
        if (damage >= enemy.maxHealth * 100) tryUnlockAchievement("overkill", state);
        if (enemy.slowEffect && enemy.slowEndTime && now < enemy.slowEndTime) {
          tryUnlockAchievement("slow_kill", state);
        }
        processGuardianKill(enemy, state);
        arrowSlimeChildren.push(...spawnSplitterChildren(enemy));
      });

      // Check achievement events from skills
      if (achievementEvents.criticalHitCount > 0) {
        state.core.totalCriticalHits += achievementEvents.criticalHitCount;
      }
      if (achievementEvents.splashHitCounts) {
        if (achievementEvents.splashHitCounts.some((count) => count >= 3)) {
          tryUnlockAchievement("splash_multi", state);
        }
      }

      // 10c. HANDLE SPLASH KILLS (enemies killed by splash damage mutation)
      const splashKilled = enemiesAfterArrowImpacts.filter((e) => e.health <= 0);
      const deathSkills = getAllActiveSkills(state.core.purchases).filter(
        (s) => s.onEnemyDeath
      );
      const splashSlimeChildren: EnemyType[] = [];
      const splashDeathContext = deathSkills.length > 0 ? {
        purchases: state.core.purchases,
        elements: updatedElements,
        enemies: enemiesAfterArrowImpacts,
        arrows: [] as ArrowType[],
        skillVisuals: state.visuals.skillVisuals,
        bonusDamage: [],
        vortexes: [],
        tornados: [],
        snowBanks: [],
        aoeZones: [],
        landMines: [],
        flowers: [],
        predictedArrowDamage: finalPredictedArrowDamage,
        damageNumbers: state.visuals.damageNumbers,
        coneEffects: state.visuals.coneEffects,
        lightningBolts: [],
        achievementEvents: { criticalHitCount: 0 },
      } : null;
      splashKilled.forEach((enemy) => {
        // Fire onEnemyDeath skill handlers (e.g. shatter)
        if (splashDeathContext) {
          deathSkills.forEach((skill) => {
            skill.onEnemyDeath!(enemy, splashDeathContext);
          });
        }
        state.core.totalEnemiesKilled++;
        const { goldGained: splashGold, goldPopups: splashPopups } = handleEnemyDeath(enemy, now, goldMultiplier);
        state.core.gold += splashGold;
        state.core.totalGoldEarned += splashGold;
        state.visuals.goldPopups.push(...splashPopups);
        checkEnemyKillAchievements(enemy, state);
        processGuardianKill(enemy, state);
        splashSlimeChildren.push(...spawnSplitterChildren(enemy));
      });

      // 9a. FATAL BONDS DAMAGE SHARING (after all other damage, before dead removal)
      if (bondHealthSnapshot.size > 0) {
        const bondDamageNumbers = processFatalBonds(
          enemiesAfterArrowImpacts,
          bondHealthSnapshot,
          now,
          updatedElements,
          state.core.mageProgress,
        );
        state.visuals.damageNumbers.push(...bondDamageNumbers);

        // Handle bond kills (enemies killed by shared damage)
        const alreadyKilledIds = new Set([
          ...splashKilled.map((e) => e.id),
          ...killedEnemies.map((k) => k.enemy.id),
        ]);
        const bondKilled = enemiesAfterArrowImpacts.filter(
          (e) => e.health <= 0 && e.bondGroupId && !alreadyKilledIds.has(e.id)
        );
        bondKilled.forEach((enemy) => {
          if (splashDeathContext) {
            deathSkills.forEach((skill) => {
              skill.onEnemyDeath!(enemy, splashDeathContext);
            });
          }
          state.core.totalEnemiesKilled++;
          const { goldGained: bondGold, goldPopups: bondPopups } = handleEnemyDeath(enemy, now, goldMultiplier);
          state.core.gold += bondGold;
          state.core.totalGoldEarned += bondGold;
          state.visuals.goldPopups.push(...bondPopups);
          checkEnemyKillAchievements(enemy, state);
          processGuardianKill(enemy, state);
          splashSlimeChildren.push(...spawnSplitterChildren(enemy));
        });
      }

      // Phoenix: every kill this tick (arrows, which leave the list as they die, and
      // anything else that hit 0 HP) sends its soul to the egg; a hatch sweeps the field.
      const killsThisTick = [...killedEnemies.map((k) => k.enemy), ...enemiesAfterArrowImpacts.filter((e) => e.health <= 0)];
      const credited = new Set<string>();
      for (const e of killsThisTick) {
        if (credited.has(e.id) || !e.lastHitBy) continue;
        credited.add(e.id);
        state.core.killsByElement[e.lastHitBy]++;
      }
      trackBalance(state, enemiesAfterArrowImpacts, killsThisTick, now);
      const phoenixResult = processPhoenix(
        state.entities.phoenix,
        state.core.purchases,
        state.core.elements,
        killsThisTick.map((e) => ({ x: e.x + 10, y: e.y + 15 })),
        now
      );
      state.entities.phoenix = phoenixResult.phoenix;
      state.entities.sweeps.push(...phoenixResult.sweeps);
      state.entities.frozenDead = raiseFrozenDead(state.entities.frozenDead, killsThisTick, state.core.purchases, now);

      // 9. REMOVE DEAD ENEMIES (after arrow impacts) + ADD SLIME CHILDREN
      const finalEnemies = [
        ...removeDeadEnemies(enemiesAfterArrowImpacts),
        ...arrowSlimeChildren,
        ...splashSlimeChildren,
      ];

      // 10. CASTLE DAMAGE CHECK
      const {
        castleHealth,
        enemies: enemiesAfterCastle,
        castleDestroyed,
      } = damageCastle(finalEnemies, state.core.castleHealth);

      if (castleDestroyed) {
        state.core.totalCastleDeaths += 1;
        state.core.castleHealth = state.core.maxCastleHealth;
        const goldBefore = state.core.gold;
        state.core.gold = Math.floor(state.core.gold / 2);
        state.entities.castleRebuild = { start: now, goldFrom: goldBefore, goldTo: state.core.gold };
        state.entities.enemies = [];
        state.entities.pendingEnemies = [];
        state.entities.arrows = [];
        state.entities.vortexes = [];
        state.entities.tornados = [];
        state.entities.snowBanks = [];
        state.entities.sweeps = [];
        state.entities.iceWalls = [];
        state.entities.golems = [];
        state.entities.dragons = [];
        state.entities.echo = { from: 0, until: 0, queue: [] };
        state.entities.iceLens = { from: 0, until: 0, flashes: [] };
        state.entities.frozenDead = [];
        state.entities.phoenix = null;
        state.entities.aoeZones = [];
        state.entities.landMines = [];
        resetSnowBankTracking();
        resetSweepTracking();
        resetFatalBondsTracking();
        resetAoeZoneTracking();
        state.entities.spawnedPowerUp = null;
        state.core.activePowerUps = [];
        state.tracking.predictedArrowDamage = new Map();
        state.visuals.goldPopups = [];
        state.visuals.xpPopups = [];
        state.visuals.damageNumbers = [];
        triggerRender();
        return;
      }

      // Update game state
      state.entities.enemies = enemiesAfterCastle;
      state.entities.vortexes = [...state.entities.vortexes, ...newVortexes];

      // Corpse Bloom: merge newly-spawned flowers into state, FIFO cap.
      if (newFlowersFromDeaths.length > 0) {
        state.entities.flowers.push(...newFlowersFromDeaths);
        const cap = SKILL_BASE_VALUES.CORPSE_BLOOM_MAX_LIVE;
        while (state.entities.flowers.length > cap) {
          state.entities.flowers.shift();
        }
      }

      const corpseBloomAttacks = calculateSkillValue(
        SKILL_BASE_VALUES.CORPSE_BLOOM_ATTACKS_BEFORE_WILT,
        "earth_corpse_bloom_attacks_upgrade",
        state.core.purchases,
      );
      const { flowers: updatedFlowers, newArrows: flowerArrows } = processFlowers(
        state.entities.flowers,
        state.entities.enemies,
        now,
        corpseBloomAttacks,
      );
      state.entities.flowers = updatedFlowers;
      state.entities.arrows = flowerArrows.length > 0
        ? [...activeArrows, ...flowerArrows]
        : activeArrows;
      state.core.gold += goldGained;
      state.core.castleHealth = castleHealth;
      state.core.elements = updatedElements;
      state.tracking.predictedArrowDamage = finalPredictedArrowDamage;

      // Update visuals
      state.visuals.goldPopups.push(...newGoldPopups);
      state.visuals.skillVisuals.push(...newSkillVisuals);
      state.visuals.damageNumbers.push(...newDamageNumbers);
      state.visuals.coneEffects.push(...arrowConeEffects);
      state.visuals.levelUpAnimations.push(...newLevelUpAnimations);
      state.visuals.floatingTexts.push(...newFloatingTexts);

      // 11. CLEANUP VISUALS (every 200ms)
      if (meta.tickCount - meta.lastCleanupTick >= GAME_TIMING.CLEANUP_TICKS) {
        const visuals = state.visuals;
        visuals.skillVisuals = visuals.skillVisuals.filter(
          (effect) => now - effect.startTime < effect.duration
        );
        visuals.floatingTexts = visuals.floatingTexts.filter(
          (text) => now - text.startTime < text.duration
        );
        visuals.damageNumbers = visuals.damageNumbers.filter(
          (dn) => now - dn.startTime < 1500
        );
        visuals.coneEffects = visuals.coneEffects.filter(
          (ce) => now - ce.startTime < ce.duration
        );
        visuals.upgradeAnimations = visuals.upgradeAnimations.filter(
          (animation) => now - animation.startTime < animation.duration
        );
        visuals.mergeAnimations = visuals.mergeAnimations.filter(
          (anim) => now - anim.startTime < anim.duration
        );
        // Process lightning bolt delayed damage (fires when charge-up ends)
        for (const bolt of visuals.lightningBolts) {
          if (bolt.pendingDamage && !bolt.damageDealt) {
            const elapsed = now - bolt.startTime;
            if (elapsed >= bolt.duration * SKILL_BASE_VALUES.FIRE_LIGHTNING_CHARGE_FRACTION) {
              bolt.damageDealt = true;
              const target = state.entities.enemies.find(
                (e) => e.id === bolt.pendingDamage!.targetId && e.health > 0
              );
              if (target) {
                const actualDamage = Math.min(bolt.pendingDamage.amount, target.health);
                hurt(target, bolt.pendingDamage.amount, "fire_lightning_bolt", now);
                visuals.damageNumbers.push(
                  createDamageNumber(
                    bolt.pendingDamage.amount,
                    target.x + 10,
                    target.y - 10,
                    bolt.pendingDamage.elementType,
                    now
                  )
                );
                grantElementXP(
                  state.core.elements,
                  bolt.pendingDamage.elementType,
                  actualDamage,
                  state.core.mageProgress?.[bolt.pendingDamage.elementType]
                );
              }
            }
          }
        }
        visuals.lightningBolts = visuals.lightningBolts.filter(
          (bolt) => now - bolt.startTime < bolt.duration
        );
        // Also clean up expired vortexes
        state.entities.vortexes = state.entities.vortexes.filter(
          (vortex) => now - vortex.startTime < vortex.duration
        );
        meta.lastCleanupTick = meta.tickCount;
      }

      // 12. CHECK ACHIEVEMENTS (every 20 ticks)
      if (meta.tickCount % 20 === 0) {
        checkStateAchievements(state);
      }

      // 13. AUTO-SAVE (every 5 seconds)
      if (meta.tickCount - meta.lastSaveTick >= GAME_TIMING.SAVE_TICKS) {
        saveGame(state);
        state.core.lastSave = now;
        meta.lastSaveTick = meta.tickCount;
      }

      // 14. TRIGGER RENDER
      triggerRender();
    }, GAME_TIMING.TICK_MS);

    return () => clearInterval(gameLoop);
  }, [stateRef.current.core.isPaused, stateRef, triggerRender]);

  const handleEnemyClick = useCallback(
    (enemy: EnemyType) => {
      const state = stateRef.current;
      if (state.core.isPaused) return;

      const now = Date.now();
      const clickDmgMultiplier = getDamageMultiplier(state.core.activePowerUps, now);
      const clickGoldMultiplier = getGoldMultiplier(state.core.activePowerUps, now);
      const clickDamage = Math.floor(state.core.clickDamage * clickDmgMultiplier);

      const { enemy: damagedEnemy, isDead } = damageEnemy(enemy, clickDamage, "click");

      state.visuals.damageNumbers.push({
        id: `dmg_click_${now}_${Math.random().toString(36).substr(2, 6)}`,
        damage: clickDamage,
        x: enemy.x + (Math.random() - 0.5) * 20,
        y: enemy.y - 10,
        elementType: "air",
        startTime: now,
      });

      state.entities.enemies = state.entities.enemies.map((e) =>
        e.id === enemy.id ? damagedEnemy : e
      );

      if (isDead) {
        const { goldGained, goldPopups: deathPopups } = handleEnemyDeath(
          enemy,
          now,
          clickGoldMultiplier
        );
        state.entities.enemies = state.entities.enemies.filter(
          (e) => e.id !== enemy.id
        );
        state.entities.enemies.push(...spawnSplitterChildren(enemy));
        state.core.gold += goldGained;
        state.core.totalGoldEarned += goldGained;
        state.core.totalEnemiesKilled++;
        state.visuals.goldPopups.push(...deathPopups);
        checkEnemyKillAchievements(enemy, state);
        processGuardianKill(enemy, state);
      }

      triggerRender();
    },
    [stateRef, triggerRender]
  );

  const handlePowerUpClick = useCallback(() => {
    const state = stateRef.current;
    const spawned = state.entities.spawnedPowerUp;
    if (!spawned) return;

    const def = getPowerUpDef(spawned.powerUpId);
    if (!def) return;

    const now = Date.now();

    // Compute amounts before applyEffect mutates state
    const goldAmount = getGoldDropAmount(state, def.id);
    const xpAmount = getXpDropAmount(state, def.id);

    // Resolve element type for element-specific buffs (before applyEffect)
    const elementType = def.resolveElementType?.(state);

    // Track power-up collection
    state.core.totalPowerUpsCollected += 1;
    if (!state.core.collectedPowerUpTypes.includes(def.id)) {
      state.core.collectedPowerUpTypes.push(def.id);
    }

    // Apply the effect
    def.applyEffect(state);

    // If duration buff, add to active power-ups
    if (def.duration > 0) {
      state.core.activePowerUps.push({
        id: `active_${now}_${Math.random().toString(36).substr(2, 9)}`,
        powerUpId: def.id,
        startTime: now,
        duration: def.duration,
        elementType,
      });
    }

    // Instant gold power-ups show standard gold popup
    if (goldAmount > 0) {
      state.visuals.goldPopups.push({
        id: `gold_${now}_${Math.random()}`,
        x: spawned.x,
        y: spawned.y,
        amount: goldAmount,
        startTime: now,
      });
    }

    // Instant XP power-ups show XP popup
    if (xpAmount > 0) {
      state.visuals.xpPopups.push({
        id: `xp_${now}_${Math.random()}`,
        x: spawned.x,
        y: spawned.y,
        amount: xpAmount,
        startTime: now,
        elementType,
      });
    }

    // Remove from battlefield
    state.entities.spawnedPowerUp = null;
    triggerRender();
  }, [stateRef, triggerRender]);

  const handleGoldPopupComplete = useCallback(
    (id: string) => {
      stateRef.current.visuals.goldPopups =
        stateRef.current.visuals.goldPopups.filter((p) => p.id !== id);
      triggerRender();
    },
    [stateRef, triggerRender]
  );

  const handleXpPopupComplete = useCallback(
    (id: string) => {
      stateRef.current.visuals.xpPopups =
        stateRef.current.visuals.xpPopups.filter((p) => p.id !== id);
      triggerRender();
    },
    [stateRef, triggerRender]
  );

  const handleLevelUpComplete = useCallback(
    (id: string) => {
      stateRef.current.visuals.levelUpAnimations =
        stateRef.current.visuals.levelUpAnimations.filter((a) => a.id !== id);
      triggerRender();
    },
    [stateRef, triggerRender]
  );

  const handleFloatingTextComplete = useCallback(
    (id: string) => {
      stateRef.current.visuals.floatingTexts =
        stateRef.current.visuals.floatingTexts.filter((t) => t.id !== id);
      triggerRender();
    },
    [stateRef, triggerRender]
  );

  const handleUpgradeComplete = useCallback(
    (id: string) => {
      stateRef.current.visuals.upgradeAnimations =
        stateRef.current.visuals.upgradeAnimations.filter((a) => a.id !== id);
      triggerRender();
    },
    [stateRef, triggerRender]
  );

  const handleDamageNumberComplete = useCallback(
    (id: string) => {
      stateRef.current.visuals.damageNumbers =
        stateRef.current.visuals.damageNumbers.filter((dn) => dn.id !== id);
      triggerRender();
    },
    [stateRef, triggerRender]
  );

  const handleMergeComplete = useCallback(
    (id: string) => {
      stateRef.current.visuals.mergeAnimations =
        stateRef.current.visuals.mergeAnimations.filter((a) => a.id !== id);
      triggerRender();
    },
    [stateRef, triggerRender]
  );

  const handleAchievementPopupComplete = useCallback(() => {
    stateRef.current.visuals.achievementQueue.shift();
    triggerRender();
  }, [stateRef, triggerRender]);

  // Read current state for rendering
  const { core, entities, visuals } = stateRef.current;

  const hasEarthquake = visuals.skillVisuals.some(
    (e) => e.style === "earthquake"
  );

  return (
    <div className={`game-area${hasEarthquake ? " game-area-shake" : ""}`} ref={gameAreaRef}>
      <div className="battlefield">
        <Castle />
        {entities.castleRebuild && <CastleRebuildLayer rebuild={entities.castleRebuild} />}

        {entities.defenders.map((defender) => {
          let fissureProgress: { current: number; max: number } | undefined;
          if (defender.type === "earth" && core.purchases["earth_fissure"]) {
            const hitsRequired = calculateSkillValue(
              SKILL_BASE_VALUES.EARTH_FISSURE_HITS,
              "earth_fissure_hits_upgrade",
              core.purchases,
            );
            fissureProgress = {
              current: Math.min(defender.attackCount || 0, hitsRequired),
              max: hitsRequired,
            };
          }
          let madnessProgress: { current: number; max: number } | undefined;
          if (defender.type === "air" && core.purchases["air_madness"]) {
            madnessProgress = {
              current: defender.madnessStacks || 0,
              max: SKILL_BASE_VALUES.AIR_MADNESS_STACKS,
            };
          }
          return (
            <Defender
              key={defender.id}
              {...defender}
              onClick={onMageClick && (() => onMageClick(defender.type))}
              mageProgress={core.mageProgress[defender.type]}
              isSpeedBuffed={!!entities.attackSpeedBuff}
              fallen={magesFallen(entities.castleRebuild, Date.now())}
              fissureProgress={fissureProgress}
              madnessProgress={madnessProgress}
            />
          );
        })}

        <ProjectileLayer arrows={entities.arrows} />

        {entities.enemies.map((enemy) => (
          <Enemy
            key={enemy.id}
            enemy={enemy}
            onClick={handleEnemyClick}
            isPaused={core.isPaused}
          />
        ))}

        <EnemyStatusLayer enemies={entities.enemies} />

        {entities.enemies.some((e) => e.bondGroupId) && (
          <FatalBondsEffect enemies={entities.enemies} />
        )}

        {entities.spawnedPowerUp && (
          <SpawnedPowerUpComponent
            powerUp={entities.spawnedPowerUp}
            onClick={handlePowerUpClick}
          />
        )}


        {visuals.goldPopups.map((popup) => (
          <GoldPopup
            key={popup.id}
            id={popup.id}
            x={popup.x}
            y={popup.y}
            amount={popup.amount}
            onComplete={() => handleGoldPopupComplete(popup.id)}
          />
        ))}

        {visuals.xpPopups.map((popup) => (
          <XpPopup
            key={popup.id}
            id={popup.id}
            x={popup.x}
            y={popup.y}
            amount={popup.amount}
            elementType={popup.elementType}
            onComplete={() => handleXpPopupComplete(popup.id)}
          />
        ))}

        {visuals.skillVisuals.map((visual) => (
          <SkillVisualComponent
            key={visual.id}
            visual={visual}
            currentTime={Date.now()}
          />
        ))}

        {visuals.levelUpAnimations.map((animation) => (
          <LevelUpAnimationComponent
            key={animation.id}
            animation={animation}
            onComplete={handleLevelUpComplete}
          />
        ))}

        {visuals.floatingTexts.map((text) => (
          <FloatingText
            key={text.id}
            text={text}
            onComplete={handleFloatingTextComplete}
          />
        ))}

        {visuals.coneEffects?.map((effect) => (
          <ConeEffectComponent key={effect.id} effect={effect} />
        ))}

        {entities.vortexes?.map((vortex) => (
          <VortexEffect key={vortex.id} vortex={vortex} />
        ))}

        {entities.tornados?.map((tornado) => (
          <TornadoEffect key={tornado.id} tornado={tornado} />
        ))}

        {entities.iceWalls.length > 0 && <IceWallLayer walls={entities.iceWalls} />}
        {entities.golems.length > 0 && <GolemLayer golems={entities.golems} />}
        {entities.frozenDead.length > 0 && <FrozenDeadLayer thralls={entities.frozenDead} />}
        {entities.phoenix && <PhoenixLayer phoenix={entities.phoenix} />}
        {entities.dragons.length > 0 && <DragonLayer dragons={entities.dragons} />}
        <BalancePanel />
        {entities.enemies.some((e) => e.carried) && <SnowballCargoLayer enemies={entities.enemies} />}
        {(Date.now() < entities.iceLens.until || entities.iceLens.flashes.length > 0) && <IceLensLayer lens={entities.iceLens} />}
        {Date.now() < entities.echo.until && <EchoLayer echo={entities.echo} defenders={entities.defenders} />}

        {entities.snowBanks?.map((snowBank) => (
          <SnowBankEffect key={snowBank.id} snowBank={snowBank} />
        ))}

        {entities.landMines?.map((mine) => (
          <LandMineEffect key={mine.id} mine={mine} />
        ))}

        {entities.flowers?.map((flower) => (
          <FlowerEffect
            key={flower.id}
            flower={flower}
            currentTime={Date.now()}
          />
        ))}

        {visuals.lightningBolts?.map((bolt) => (
          <LightningBoltEffect key={bolt.id} bolt={bolt} />
        ))}

        {visuals.upgradeAnimations?.map((animation) => (
          <UpgradeBurst
            key={animation.id}
            animation={animation}
            onComplete={handleUpgradeComplete}
          />
        ))}

        {visuals.damageNumbers?.map((damageNumber) => (
          <DamageNumber
            key={damageNumber.id}
            damage={damageNumber.damage}
            x={damageNumber.x}
            y={damageNumber.y}
            elementType={damageNumber.elementType}
            isCritical={damageNumber.isCritical}
            onComplete={() => handleDamageNumberComplete(damageNumber.id)}
          />
        ))}

        {visuals.mergeAnimations?.map((animation) => (
          <MergeAnimationComponent
            key={animation.id}
            animation={animation}
            onComplete={handleMergeComplete}
          />
        ))}

        {visuals.achievementQueue.length > 0 && (
          <AchievementPopup
            achievementId={visuals.achievementQueue[0]}
            onComplete={handleAchievementPopupComplete}
          />
        )}
      </div>
    </div>
  );
};

export default GameArea;
