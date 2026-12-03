import { BALANCE_RUN_KEY } from "./gameLogic/balanceLog";
import type { GameState } from "../types/GameStateSlices";
import type { MageProgress } from "../types/GameState";
import type { ElementType } from "../data/elements";
import { getBaseDamageWithLevelBonus, elements as elementConfig } from "../data/elements";
import {
  createInitialCoreState,
  createInitialEntityState,
  createInitialVisuals,
  createInitialMageProgress,
} from "./initialState";
import { progressFromTotalStars, getStarDamageMultiplier, getHireMageCost } from "./starSystem";
import { MAGE_Y } from "../constants/gameDimensions";

// Skills that were replaced in a slot: a save that bought the old one owns the new one.
const RENAMED_SKILLS: Record<string, string> = {
  fire_percentage_damage: "fire_ring_of_fire",
};

const renameSkills = (purchases: Record<string, number>) => {
  const out = { ...purchases };
  for (const [from, to] of Object.entries(RENAMED_SKILLS)) {
    if (out[from]) {
      out[to] = out[from];
      delete out[from];
    }
  }
  return out;
};

const SAVE_KEY = "towerDefenseSave";

export const saveGame = (state: GameState): void => {
  try {
    // Only save persistent state - exclude visual effects and transient entities
    const saveData = JSON.stringify({
      core: state.core,
      entities: {
        enemies: state.entities.enemies,
        defenders: state.entities.defenders.filter((d) => !d.mirror), // Mirror Image copies are temporary
        // Don't save arrows - they're transient
        // Don't save vortexes - they're transient
      },
      tracking: {
        // predictedArrowDamage not saved - invalid without arrows which are transient
        globalSkillCooldowns: state.tracking.globalSkillCooldowns,
      },
      // Visual effects are NOT saved - they're ephemeral
    });
    localStorage.setItem(SAVE_KEY, saveData);
  } catch (error) {
    console.error("Failed to save game:", error);
  }
};

export const loadGame = (): GameState | null => {
  try {
    const savedData = localStorage.getItem(SAVE_KEY);
    if (!savedData) return null;

    const parsed = JSON.parse(savedData);

    // Reconstruct state with defaults for missing fields
    const defaultCore = createInitialCoreState();
    const defaultEntities = createInitialEntityState();

    // Migrate mageProgress if missing (old save format)
    const OLD_TIER_MAP: Record<string, number> = { bronze: 0, silver: 1, gold: 2 };
    let mageProgress: Record<ElementType, MageProgress>;
    if (parsed.core?.mageProgress) {
      mageProgress = parsed.core.mageProgress;
      // Migrate old tier names (bronze/silver/gold) to new rank names
      const elementTypesForMigration: ElementType[] = ["fire", "ice", "earth", "air"];
      elementTypesForMigration.forEach((et) => {
        const p = mageProgress[et];
        if (p && p.tier in OLD_TIER_MAP) {
          const oldTotal = OLD_TIER_MAP[p.tier] * 5 + p.stars;
          mageProgress[et] = progressFromTotalStars(oldTotal);
        }
      });
    } else {
      // Derive from existing purchases
      const purchases = parsed.core?.purchases ?? {};
      mageProgress = createInitialMageProgress();
      const elementTypes: ElementType[] = ["fire", "ice", "earth", "air"];
      elementTypes.forEach((et) => {
        const count = purchases[et] || 0;
        const totalStars = count < 3 ? 1 : Math.floor((count - 1) / 2) + 1;
        mageProgress[et] = progressFromTotalStars(totalStars);
      });
    }

    // Recalculate element damage from raw config * star multiplier
    const loadedElements = parsed.core?.elements ?? defaultCore.elements;
    const elementTypes: ElementType[] = ["fire", "ice", "earth", "air"];
    elementTypes.forEach((et) => {
      if (loadedElements[et]) {
        const starMult = getStarDamageMultiplier(mageProgress[et]);
        const baseDamage = getBaseDamageWithLevelBonus(et, loadedElements[et].level);
        loadedElements[et].baseStats.damage = Math.floor(baseDamage * starMult);
      }
    });

    // One mage per element: drop extras (refunding their hire cost), put each
    // in its row, and take attack speed from the current element config.
    let defenders = parsed.entities?.defenders ?? defaultEntities.defenders;
    let refund = 0;
    elementTypes.forEach((et) => {
      const magesOfType = defenders.filter((d: { type: ElementType }) => d.type === et);
      const extras = magesOfType.slice(1);
      refund += extras.length * getHireMageCost(mageProgress[et]);
      defenders = defenders.filter((d: { id: string }) => !extras.some((r: { id: string }) => r.id === d.id));
      if (magesOfType[0]) {
        magesOfType[0].y = MAGE_Y[et];
        magesOfType[0].attackSpeed = elementConfig[et].baseStats.attackSpeed;
      }
    });

    const validatedState: GameState = {
      core: {
        gold: (parsed.core?.gold ?? defaultCore.gold) + refund,
        castleHealth: parsed.core?.castleHealth ?? defaultCore.castleHealth,
        maxCastleHealth: parsed.core?.maxCastleHealth ?? defaultCore.maxCastleHealth,
        timeSurvived: parsed.core?.timeSurvived ?? defaultCore.timeSurvived,
        clickDamage: parsed.core?.clickDamage ?? defaultCore.clickDamage,
        difficultyLevel: parsed.core?.difficultyLevel ?? defaultCore.difficultyLevel,
        isPaused: parsed.core?.isPaused ?? defaultCore.isPaused,
        lastSave: parsed.core?.lastSave ?? defaultCore.lastSave,
        purchases: renameSkills(parsed.core?.purchases ?? defaultCore.purchases),
        elements: loadedElements,
        mageProgress,
        achievements: parsed.core?.achievements ?? defaultCore.achievements,
        totalEnemiesKilled: parsed.core?.totalEnemiesKilled ?? defaultCore.totalEnemiesKilled,
        killsByElement: { ...defaultCore.killsByElement, ...parsed.core?.killsByElement },
        totalGoldSpent: parsed.core?.totalGoldSpent ?? defaultCore.totalGoldSpent,
        totalGoldEarned: parsed.core?.totalGoldEarned ?? defaultCore.totalGoldEarned,
        totalMerges: parsed.core?.totalMerges ?? defaultCore.totalMerges,
        totalPowerUpsCollected: parsed.core?.totalPowerUpsCollected ?? defaultCore.totalPowerUpsCollected,
        totalCriticalHits: parsed.core?.totalCriticalHits ?? defaultCore.totalCriticalHits,
        totalCastleDeaths: parsed.core?.totalCastleDeaths ?? defaultCore.totalCastleDeaths,
        collectedPowerUpTypes: parsed.core?.collectedPowerUpTypes ?? defaultCore.collectedPowerUpTypes,
        activePowerUps: (parsed.core?.activePowerUps ?? []).filter(
          (p: { startTime: number; duration: number }) => Date.now() < p.startTime + p.duration
        ),
        guardianMilestonesDefeated: parsed.core?.guardianMilestonesDefeated ?? defaultCore.guardianMilestonesDefeated,
        finalWon: parsed.core?.finalWon ?? false,
        shownTooltips: parsed.core?.shownTooltips ?? defaultCore.shownTooltips,
        sameLevelSince: parsed.core?.sameLevelSince ?? defaultCore.sameLevelSince,
        debutWavesTriggered: parsed.core?.debutWavesTriggered ?? defaultCore.debutWavesTriggered,
      },
      entities: {
        enemies: parsed.entities?.enemies ?? defaultEntities.enemies,
        pendingEnemies: [], // Always start fresh - pending enemies are transient
        defenders,
        arrows: [], // Always start fresh - arrows are transient
        vortexes: [], // Always start fresh - vortexes are transient
        tornados: [], // Always start fresh - tornados are transient
        snowBanks: [], // Always start fresh - snow banks are transient
        sweeps: [],
        iceWalls: [],
        golems: [],
        dragons: [],
        echo: { from: 0, until: 0, queue: [] },
        iceLens: { from: 0, until: 0, flashes: [] },
        frozenDead: [],
        finalWave: { ids: [], killed: [] },
        phoenix: null,
        aoeZones: [], // Always start fresh - AOE zones are transient
        landMines: [], // Always start fresh - land mines are transient
        flowers: [],
        spawnedPowerUp: null, // Transient - not saved
      },
      tracking: {
        predictedArrowDamage: new Map(), // Always start fresh - predictions are invalid without arrows
        globalSkillCooldowns: parsed.tracking?.globalSkillCooldowns ?? {},
      },
      visuals: createInitialVisuals(), // Always start fresh - visuals are ephemeral
    };

    return validatedState;
  } catch (error) {
    console.error("Failed to load game:", error);
    return null;
  }
};

export const clearSave = (): void => {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(BALANCE_RUN_KEY);
  } catch (error) {
    console.error("Failed to clear save:", error);
  }
};

export const hasSaveData = (): boolean => {
  return localStorage.getItem(SAVE_KEY) !== null;
};
