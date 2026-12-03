import type { CastleRebuild } from "../types/GameState";
import { GAME_TIMING } from "../constants/gameTiming";

const { CASTLE_CRUMBLE_MS, CASTLE_REBUILD_MS, CASTLE_RISE_MS } = GAME_TIMING;
export const CASTLE_REBUILD_TOTAL_MS = CASTLE_CRUMBLE_MS + CASTLE_REBUILD_MS + CASTLE_RISE_MS;

export const isRebuilding = (r: CastleRebuild | undefined, now: number): r is CastleRebuild =>
  !!r && now < r.start + CASTLE_REBUILD_TOTAL_MS;

/** 0 → 1 through the rebuild window (0 while crumbling, 1 once rebuilt). */
export const rebuildProgress = (r: CastleRebuild, now: number) =>
  Math.max(0, Math.min(1, (now - r.start - CASTLE_CRUMBLE_MS) / CASTLE_REBUILD_MS));

/** The gold counter while the castle is rebuilt: ticking down from goldFrom to goldTo. */
export const displayedGold = (r: CastleRebuild | undefined, gold: number, now: number) => {
  if (!isRebuilding(r, now)) return gold;
  const q = rebuildProgress(r, now);
  const eased = q * q * (3 - 2 * q);
  return Math.round(r.goldFrom + (r.goldTo - r.goldFrom) * eased);
};

/** Whether the mages are down: from the crumble until the wall is rebuilt. */
export const magesFallen = (r: CastleRebuild | undefined, now: number) =>
  isRebuilding(r, now) && now < r.start + CASTLE_CRUMBLE_MS + CASTLE_REBUILD_MS;
