import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import type { SweepData } from "../../types/GameState";

/**
 * Where a sweep's front is: it crosses from the castle wall to the far edge of
 * the field over `duration`. Shared by the game logic and the renderers so what
 * you see is where the hits land.
 */
export const sweepFrontX = (startTime: number, duration: number, currentTime: number) =>
  GAME_DIMENSIONS.CASTLE_WIDTH +
  Math.min(1, Math.max(0, (currentTime - startTime) / duration)) * (GAME_DIMENSIONS.WIDTH - GAME_DIMENSIONS.CASTLE_WIDTH);

/** A sweep's lane at `progress` (0-1 across the field): it drifts and grows towards endY/endRadius. */
export const sweepLaneAt = (lane: NonNullable<SweepData["lane"]>, progress: number) => ({
  y: lane.y + ((lane.endY ?? lane.y) - lane.y) * progress,
  radius: lane.radius + ((lane.endRadius ?? lane.radius) - lane.radius) * progress,
});
