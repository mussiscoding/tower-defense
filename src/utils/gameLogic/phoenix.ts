import type { ElementData, PhoenixData, SweepData } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import { SKILL_BASE_VALUES } from "../../data/allSkills";
import { calculateSkillValue } from "../skills";
import type { SweepDirection } from "./sweepFront";

/** Which way the phoenix flies from an egg on this side. */
export const phoenixDirection = (side: PhoenixData["side"]): SweepDirection => (side === "top" ? "down" : "up");

const MAX_INCOMING = 30; // souls in the air at once; more kills than this still count

/**
 * The Phoenix cycle: every kill sends its soul to the egg; when it has enough
 * it hatches and the phoenix sweeps the whole field (a sweep), then turns to
 * ash on the far side and is reborn as an egg there. Returns the updated state
 * and any sweep to add.
 */
export const processPhoenix = (
  phoenix: PhoenixData | null,
  purchases: Record<string, number>,
  elements: Record<ElementType, ElementData>,
  kills: { x: number; y: number }[],
  currentTime: number,
): { phoenix: PhoenixData | null; sweeps: SweepData[] } => {
  if (!purchases["fire_phoenix"]) return { phoenix: null, sweeps: [] };
  const soulsNeeded = calculateSkillValue(SKILL_BASE_VALUES.FIRE_PHOENIX_SOULS, "fire_phoenix_souls_upgrade", purchases);
  const p: PhoenixData = phoenix ?? { side: "top", souls: 0, soulsNeeded, incoming: [] };
  p.soulsNeeded = soulsNeeded;
  const sweeps: SweepData[] = [];

  // Flight over: it burns out on the far side and is reborn there as an egg.
  if (p.flightStart !== undefined && currentTime >= p.flightStart + SKILL_BASE_VALUES.FIRE_PHOENIX_FLIGHT_MS) {
    p.side = p.side === "top" ? "bottom" : "top";
    p.souls = 0;
    p.hatchAt = undefined;
    p.flightStart = undefined;
    p.rebornAt = currentTime;
  }
  const isEgg = p.hatchAt === undefined && (p.rebornAt === undefined || currentTime >= p.rebornAt + SKILL_BASE_VALUES.FIRE_PHOENIX_REBIRTH_MS);

  if (isEgg) {
    // Souls rise from every kill and fly to the egg.
    for (const k of kills) {
      if (p.incoming.length < MAX_INCOMING) p.incoming.push({ fromX: k.x, fromY: k.y, startTime: currentTime });
      else p.souls++;
    }
    const arrived = p.incoming.filter((s) => currentTime >= s.startTime + SKILL_BASE_VALUES.FIRE_PHOENIX_SOUL_MS).length;
    p.incoming = p.incoming.filter((s) => currentTime < s.startTime + SKILL_BASE_VALUES.FIRE_PHOENIX_SOUL_MS);
    p.souls += arrived;

    if (p.souls >= p.soulsNeeded) {
      p.hatchAt = currentTime;
      p.flightStart = currentTime + SKILL_BASE_VALUES.FIRE_PHOENIX_HATCH_MS;
      p.incoming = [];
      sweeps.push({
        id: `phoenix_${currentTime}`,
        element: "fire",
        source: "fire_phoenix",
        startTime: p.flightStart,
        duration: SKILL_BASE_VALUES.FIRE_PHOENIX_FLIGHT_MS,
        damage: Math.max(1, Math.floor((elements.fire?.baseStats.damage || 9) * SKILL_BASE_VALUES.FIRE_PHOENIX_DAMAGE_MULT)),
        direction: phoenixDirection(p.side),
      });
    }
  }

  return { phoenix: p, sweeps };
};
