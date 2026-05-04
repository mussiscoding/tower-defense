import type { Enemy, AoeZoneData, DamageNumber } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import type { ElementData, MageProgress } from "../../types/GameState";
import { createDamageNumber } from "./uiUtils";
import { grantElementXP } from "./mutations";

const FLUSH_INTERVAL = 5; // Flush accumulated damage every 5 ticks (250ms)

interface AoeZoneProcessing {
  accumulatedDamage: Map<string, number>;
  ticksSinceFlush: number;
}

// Module-level tracking for damage batching (transient, not saved)
const aoeZoneTracking = new Map<string, AoeZoneProcessing>();

/** Call on game reset to prevent stale tracking entries. */
export const resetAoeZoneTracking = () => {
  aoeZoneTracking.clear();
};

/**
 * Process all active AOE zones: apply slow + damage to enemies inside radius.
 * Mutates enemies in place. Returns filtered active zones and damage numbers.
 */
export const processAoeZones = (
  zones: AoeZoneData[],
  enemies: Enemy[],
  elements: Record<ElementType, ElementData>,
  currentTime: number,
  mageProgress?: Record<ElementType, MageProgress>
): { activeZones: AoeZoneData[]; damageNumbers: DamageNumber[] } => {
  const damageNumbers: DamageNumber[] = [];

  // Filter to active zones
  const activeZones: AoeZoneData[] = [];
  for (const zone of zones) {
    if (currentTime < zone.startTime + zone.duration) {
      activeZones.push(zone);
    }
  }

  // Clean up tracking for expired zones
  if (aoeZoneTracking.size > 0) {
    for (const [id] of aoeZoneTracking) {
      if (!activeZones.some((z) => z.id === id)) {
        aoeZoneTracking.delete(id);
      }
    }
  }

  for (const zone of activeZones) {
    // Get or create tracking
    if (!aoeZoneTracking.has(zone.id)) {
      aoeZoneTracking.set(zone.id, {
        accumulatedDamage: new Map(),
        ticksSinceFlush: 0,
      });
    }
    const tracking = aoeZoneTracking.get(zone.id)!;

    const radiusSq = zone.radius * zone.radius;

    for (const enemy of enemies) {
      if (enemy.health <= 0) continue;
      const enemyX = enemy.x + 10;
      const enemyY = enemy.y + 15;
      const dx = enemyX - zone.x;
      const dy = enemyY - zone.y;
      if (dx * dx + dy * dy <= radiusSq) {
        if (zone.slowEffect > 0) {
          enemy.slowEffect = Math.max(enemy.slowEffect || 0, zone.slowEffect);
          enemy.slowEndTime = Math.max(enemy.slowEndTime || 0, currentTime + 200);
        }
        enemy.health = Math.max(0, enemy.health - zone.damagePerTick);
        const accumulated = (tracking.accumulatedDamage.get(enemy.id) || 0) + zone.damagePerTick;
        tracking.accumulatedDamage.set(enemy.id, accumulated);
      }
    }

    // Flush accumulated damage numbers periodically
    tracking.ticksSinceFlush++;
    if (tracking.ticksSinceFlush >= FLUSH_INTERVAL) {
      tracking.ticksSinceFlush = 0;
      for (const [enemyId, accumulated] of tracking.accumulatedDamage) {
        const enemy = enemies.find((e) => e.id === enemyId);
        if (enemy && accumulated > 0) {
          damageNumbers.push(
            createDamageNumber(accumulated, enemy.x + 10, enemy.y - 10, zone.elementType, currentTime)
          );
          grantElementXP(elements, zone.elementType, accumulated, mageProgress?.[zone.elementType]);
        }
      }
      tracking.accumulatedDamage.clear();
    }
  }

  return { activeZones, damageNumbers };
};
