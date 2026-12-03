import type { GameState } from "../../types/GameStateSlices";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { createEnemy } from "./enemy";
import { tryUnlockAchievement } from "../achievementUtils";
import {
  FINAL_GUARDIAN_BASE,
  FINAL_GUARDIAN_SPRITES,
  FINAL_LEVEL,
  WAVE_BASE_HP,
  WAVE_GROWTH_RATE,
  isFinalGuardian,
} from "./waveGenerator";

const HP_MULT = 3; // x the level-100 wave budget, each (like every guardian)
const SPAWN_GAP_MS = 500; // between guardians marching in

/**
 * Level 100, the final level: one guardian of every enemy type. They must all
 * die: if any gets through (or the castle falls), the whole set comes back at
 * full health. Killing the last one wins the game: the level-100 achievement,
 * and the "you win" screen (visuals.victory, which pauses the game). Normal
 * waves keep coming throughout. Called once per tick.
 */
export const processFinalLevel = (state: GameState, now: number) => {
  const { core, entities } = state;
  if (core.finalWon || core.difficultyLevel < FINAL_LEVEL) return;
  const wave = entities.finalWave;

  if (wave.ids.length > 0 && wave.killed.length >= wave.ids.length) {
    core.finalWon = true;
    wave.ids = [];
    wave.killed = [];
    tryUnlockAchievement("level_100", state);
    core.isPaused = true;
    state.visuals.victory = true;
    return;
  }

  const present = new Set([...entities.enemies, ...entities.pendingEnemies].filter((e) => isFinalGuardian(e.guardianMilestone)).map((e) => e.id));
  const lost = wave.ids.some((id) => !present.has(id) && !wave.killed.includes(id));
  if (wave.ids.length > 0 && !lost) return;

  // (Re)spawn the full set, clearing any left from a failed attempt or a reload.
  entities.enemies = entities.enemies.filter((e) => !isFinalGuardian(e.guardianMilestone));
  entities.pendingEnemies = entities.pendingEnemies.filter((e) => !isFinalGuardian(e.guardianMilestone));
  const hp = HP_MULT * Math.floor(WAVE_BASE_HP * Math.pow(WAVE_GROWTH_RATE, FINAL_LEVEL - 1));
  const lanes = FINAL_GUARDIAN_SPRITES.map((_, i) => 40 + ((GAME_DIMENSIONS.HEIGHT - 120) * ((i * 5) % FINAL_GUARDIAN_SPRITES.length)) / (FINAL_GUARDIAN_SPRITES.length - 1));
  wave.ids = [];
  wave.killed = [];
  FINAL_GUARDIAN_SPRITES.forEach((_, i) => {
    const g = createEnemy(GAME_DIMENSIONS.WIDTH, lanes[i], hp, { enemyType: "guardian", speed: 0.8 });
    g.guardianMilestone = FINAL_GUARDIAN_BASE + i;
    g.spawnTime = now + i * SPAWN_GAP_MS;
    entities.pendingEnemies.push(g);
    wave.ids.push(g.id);
  });
};
