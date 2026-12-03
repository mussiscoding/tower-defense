import type { Enemy } from "../../types/GameState";
import type { GameState } from "../../types/GameStateSlices";
import type { ElementType } from "../../data/elements";
import { getTotalStars } from "../starSystem";
import { checkCoverage, recentDps } from "./damageLedger";

/** A balance snapshot: the last minute's damage by source, as % of the total. */
export interface BalanceSnapshot {
  at: number; // Date.now()
  played: number; // core.timeSurvived
  wave: number;
  mages: Record<ElementType, { level: number; stars: number }>;
  total: number; // damage per second over the last minute
  pct: Record<string, number>; // share of it by source, to 0.1%
  bought: Record<string, number>; // skills and upgrades owned (core.purchases, without the zeros)
}

// In dev, snapshots are posted to the Vite dev server, which appends them to
// investigations/balance-<run>.jsonl (vite.config.ts). A run is one playthrough:
// its id lives in localStorage and is cleared with the save, so a reset starts a new file.
export const BALANCE_RUN_KEY = "towerDefenseBalanceRun";
const SNAPSHOT_MS = 30000;

let lastHealth = new Map<string, number>();
let lastSnapshotAt = 0;

const runId = (): string => {
  try {
    let id = localStorage.getItem(BALANCE_RUN_KEY);
    if (!id) {
      id = new Date().toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-");
      localStorage.setItem(BALANCE_RUN_KEY, id);
    }
    return id;
  } catch {
    return "unsaved";
  }
};

/**
 * Once per tick, just before dead enemies are removed: check the damage ledger
 * against the HP enemies really lost since last tick (anything it missed is
 * logged as unattributed), and every 30s append a snapshot to the balance log.
 */
export const trackBalance = (state: GameState, enemies: Enemy[], kills: Enemy[], now: number) => {
  const current = new Map(enemies.map((e) => [e.id, e.health]));
  const killed = new Set(kills.map((e) => e.id));
  let lost = 0;
  for (const [id, prev] of lastHealth) {
    const cur = current.get(id) ?? (killed.has(id) ? 0 : undefined);
    if (cur !== undefined && prev > cur) lost += prev - cur;
  }
  checkCoverage(lost, now);
  lastHealth = new Map(enemies.filter((e) => e.health > 0).map((e) => [e.id, e.health]));

  if (!import.meta.env.DEV || now - lastSnapshotAt < SNAPSHOT_MS) return;
  if (lastSnapshotAt === 0) {
    lastSnapshotAt = now; // the first window after load is only partly filled
    return;
  }
  lastSnapshotAt = now;
  const dps = recentDps(now);
  const total = Object.values(dps).reduce((a, b) => a + b, 0);
  if (total <= 0) return;
  const pct: Record<string, number> = {};
  for (const [source, v] of Object.entries(dps)) {
    const p = Math.round((v / total) * 1000) / 10;
    if (p > 0) pct[source] = p;
  }
  const mages = {} as BalanceSnapshot["mages"];
  for (const type of Object.keys(state.core.elements) as ElementType[]) {
    mages[type] = { level: state.core.elements[type].level, stars: getTotalStars(state.core.mageProgress[type]) };
  }
  const bought = Object.fromEntries(Object.entries(state.core.purchases).filter(([, n]) => n > 0));
  const snapshot: BalanceSnapshot = { at: now, played: state.core.timeSurvived, wave: state.core.difficultyLevel, mages, total, pct, bought };
  fetch(`/__balance-log?run=${runId()}`, { method: "POST", body: JSON.stringify(snapshot) }).catch(() => {});
};
