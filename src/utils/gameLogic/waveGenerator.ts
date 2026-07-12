import type { EnemyType } from "../../types/GameState";
import { ARMOR_TIERS } from "../../data/enemySprites";

export interface WaveEnemy {
  health: number;
  enemyType: EnemyType;
  speed: number;
}

export interface WaveComposition {
  totalDifficultyValue: number;
  waveEnemies: WaveEnemy[];
}

export type WaveMode = "fixed-budget" | "fixed-mean";

export const WAVE_BASE_HP = 50;
export const WAVE_GROWTH_RATE = 1.365;
const MEAN_BASE_HP = 10;
const MIN_ENEMIES = 2;
const MAX_ENEMIES = 10;
const SIGMA_RATIO = 0.33;

// Armor window grows from 1 → 2 → 3 tiers, then slides.
// Level 1-2:   [tier 0]                (1 tier — introduces armored skeleton)
// Level 3-6:   [tier 0, tier 1]        (2 tiers — adds plain skeleton)
// Level 7+:    [tier 0, tier 1, tier 2] then shifts one tier every ARMOR_WINDOW_STEP levels
const ARMOR_WINDOW_MAX_SIZE = 3;
const ARMOR_WINDOW_STEP = 7;
const ARMOR_SIZE_2_LEVEL = 3;
const ARMOR_SIZE_3_LEVEL = 7;

// Special roles: unlock levels and stat modifiers on top of the base wave HP roll.
type SpecialRole = {
  key: "bat" | "slime" | "mounted";
  weight: number;
  minLevel: number;
  hpMod: number;
  speed: number;
};

const SPECIAL_ROLES: readonly SpecialRole[] = [
  { key: "bat", weight: 5, minLevel: 5, hpMod: 0.5, speed: 2 },
  { key: "slime", weight: 2, minLevel: 10, hpMod: 0.5, speed: 0.9 },
  { key: "mounted", weight: 1, minLevel: 20, hpMod: 2.0, speed: 1.3 },
];
// Standard armor-tier weight; specials compete against this.
const STANDARD_WEIGHT = 20;
// Level at which the mounted heavy sprite changes from Orc Rider to Lancer.
// Aligned with the first all-human sliding window ([Soldier, Swordsman, Knight]).
const MOUNTED_HUMAN_MIN_LEVEL = 42;

function sampleHP(mean: number, stddev: number, min: number, max: number): number {
  const u1 = Math.random() || 0.0001;
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const raw = mean + z * stddev;
  return Math.round(Math.max(min, Math.min(max, raw)));
}

function randomEnemyCount(): number {
  return MIN_ENEMIES + Math.floor(Math.random() * (MAX_ENEMIES - MIN_ENEMIES + 1));
}

/**
 * The armor tiers available at a given difficulty level. Window grows from
 * 1 → 2 → 3 tiers, then slides one tier every ARMOR_WINDOW_STEP levels once
 * it reaches the max size. Caps at the last possible window (top 3 tiers).
 */
export function armorWindowForLevel(level: number): EnemyType[] {
  if (level < ARMOR_SIZE_2_LEVEL) return ARMOR_TIERS.slice(0, 1) as EnemyType[];
  if (level < ARMOR_SIZE_3_LEVEL) return ARMOR_TIERS.slice(0, 2) as EnemyType[];
  const shifts = Math.floor((level - ARMOR_SIZE_3_LEVEL) / ARMOR_WINDOW_STEP);
  const maxStart = ARMOR_TIERS.length - ARMOR_WINDOW_MAX_SIZE;
  const start = Math.min(shifts, maxStart);
  return ARMOR_TIERS.slice(start, start + ARMOR_WINDOW_MAX_SIZE) as EnemyType[];
}

function pickStandardTier(level: number): EnemyType {
  const window = armorWindowForLevel(level);
  return window[Math.floor(Math.random() * window.length)];
}

function pickRole(level: number): "standard" | SpecialRole["key"] {
  const available = SPECIAL_ROLES.filter((r) => level >= r.minLevel);
  const totalWeight = STANDARD_WEIGHT + available.reduce((s, r) => s + r.weight, 0);
  let roll = Math.random() * totalWeight;
  if (roll < STANDARD_WEIGHT) return "standard";
  roll -= STANDARD_WEIGHT;
  for (const r of available) {
    if (roll < r.weight) return r.key;
    roll -= r.weight;
  }
  return "standard";
}

function specialToEnemy(
  role: SpecialRole,
  baseHealth: number,
  level: number,
): WaveEnemy {
  const health = Math.max(5, Math.floor(baseHealth * role.hpMod));
  let enemyType: EnemyType;
  switch (role.key) {
    case "bat":
      enemyType = "bat";
      break;
    case "slime":
      enemyType = "slime";
      break;
    case "mounted":
      enemyType = level >= MOUNTED_HUMAN_MIN_LEVEL ? "mounted_human" : "mounted_orc";
      break;
  }
  return { health, enemyType, speed: role.speed };
}

export function generateWave(
  level: number,
  mode: WaveMode = "fixed-budget",
): WaveComposition {
  const budget = Math.floor(WAVE_BASE_HP * Math.pow(WAVE_GROWTH_RATE, level - 1));

  const enemyCount = randomEnemyCount();
  const mean =
    mode === "fixed-budget"
      ? budget / enemyCount
      : Math.floor(MEAN_BASE_HP * Math.pow(WAVE_GROWTH_RATE, level - 1));
  const stddev = mean * SIGMA_RATIO;
  const minHP = Math.max(5, Math.floor(mean * 0.3));
  const maxHP = Math.floor(mean * 2);

  const waveEnemies: WaveEnemy[] = [];
  const standardTiers: EnemyType[] = [];
  const standardHPs: number[] = [];

  // First pass: pick roles + sample HPs. Standards go into a bucket so we can
  // sort them by tier before assigning HPs (heavier armor → higher HP), so a
  // wave never shows a plain skeleton with more HP than the orc next to it.
  for (let i = 0; i < enemyCount; i++) {
    const baseHealth = sampleHP(mean, stddev, minHP, maxHP);
    const role = pickRole(level);
    if (role === "standard") {
      standardTiers.push(pickStandardTier(level));
      standardHPs.push(baseHealth);
    } else {
      const special = SPECIAL_ROLES.find((r) => r.key === role)!;
      waveEnemies.push(specialToEnemy(special, baseHealth, level));
    }
  }

  standardTiers.sort((a, b) => ARMOR_TIERS.indexOf(a) - ARMOR_TIERS.indexOf(b));
  standardHPs.sort((a, b) => a - b);
  for (let i = 0; i < standardTiers.length; i++) {
    waveEnemies.push({
      health: standardHPs[i],
      enemyType: standardTiers[i],
      speed: 1,
    });
  }

  return { totalDifficultyValue: budget, waveEnemies };
}
