import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import type { SweepData } from "../../types/GameState";

export type SweepDirection = "right" | "left" | "down" | "up";

export const isVerticalSweep = (direction: SweepDirection) => direction === "down" || direction === "up";

/**
 * Where a sweep's front is along its direction of travel, over `duration`:
 * right/left cross between the castle wall and the far edge (x), down/up cross
 * the whole field from top to bottom or back (y). Shared by the game logic and
 * the renderers so what you see is where the hits land.
 */
export const sweepFront = (startTime: number, duration: number, currentTime: number, direction: SweepDirection = "right") => {
  const p = Math.min(1, Math.max(0, (currentTime - startTime) / duration));
  const q = direction === "left" || direction === "up" ? 1 - p : p;
  return isVerticalSweep(direction)
    ? q * GAME_DIMENSIONS.HEIGHT
    : GAME_DIMENSIONS.CASTLE_WIDTH + q * (GAME_DIMENSIONS.WIDTH - GAME_DIMENSIONS.CASTLE_WIDTH);
};

/** A sweep's lane at `progress` (0-1 across the field): it drifts and grows towards endY/endRadius. */
export const sweepLaneAt = (lane: NonNullable<SweepData["lane"]>, progress: number) => ({
  y: lane.y + ((lane.endY ?? lane.y) - lane.y) * progress,
  radius: lane.radius + ((lane.endRadius ?? lane.radius) - lane.radius) * progress,
});
