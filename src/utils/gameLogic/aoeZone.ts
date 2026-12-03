import type { Enemy, AoeZoneData, DamageNumber } from "../../types/GameState";
import type { ElementType } from "../../data/elements";
import type { ElementData, MageProgress } from "../../types/GameState";
import { FLUSH_INTERVAL, flushAccumulatedDamage, type DamageFlushState } from "./damageFlush";
import { hurt } from "./damageLedger";

// Module-level tracking for damage batching (transient, not saved)
const aoeZoneTracking = new Map<string, DamageFlushState>();
// Enemies already hit by each `once` zone
const pulseHits = new Map<string, Set<string>>();

/** Call on game reset to prevent stale tracking entries. */
export const resetAoeZoneTracking = () => {
  aoeZoneTracking.clear();
  pulseHits.clear();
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

  // Clean up tracking for expired zones, flushing what they dealt since the
  // last flush (short zones end before a flush would otherwise come round)
  if (aoeZoneTracking.size > 0) {
    for (const [id, tracking] of aoeZoneTracking) {
      if (!activeZones.some((z) => z.id === id)) {
        const zone = zones.find((z) => z.id === id);
        if (zone) {
          tracking.ticksSinceFlush = FLUSH_INTERVAL - 1;
          flushAccumulatedDamage(tracking, enemies, zone.elementType, elements, currentTime, damageNumbers, mageProgress?.[zone.elementType]);
        }
        aoeZoneTracking.delete(id);
        pulseHits.delete(id);
      }
    }
  }

  for (const zone of activeZones) {
    // Skip zones that haven't started yet (delayed mortars, etc.)
    if (currentTime < zone.startTime) continue;

    // Get or create tracking
    if (!aoeZoneTracking.has(zone.id)) {
      aoeZoneTracking.set(zone.id, {
        accumulatedDamage: new Map(),
        ticksSinceFlush: 0,
      });
    }
    const tracking = aoeZoneTracking.get(zone.id)!;

    const radiusSq = zone.radius * zone.radius;
    const innerSq = (zone.innerRadius ?? 0) ** 2;
    let hit = zone.once ? pulseHits.get(zone.id) : undefined;
    if (zone.once && !hit) pulseHits.set(zone.id, (hit = new Set()));

    for (const enemy of enemies) {
      if (enemy.health <= 0) continue;
      if (hit?.has(enemy.id)) continue;
      const enemyX = enemy.x + 10;
      const enemyY = enemy.y + 15;
      const dx = enemyX - zone.x;
      const dy = enemyY - zone.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= radiusSq && distSq >= innerSq) {
        hit?.add(enemy.id);
        if (zone.slowEffect > 0) {
          enemy.slowEffect = Math.max(enemy.slowEffect || 0, zone.slowEffect);
          enemy.slowEndTime = Math.max(enemy.slowEndTime || 0, currentTime + 200);
        }
        hurt(enemy, zone.damagePerTick, zone.source, currentTime);
        const accumulated = (tracking.accumulatedDamage.get(enemy.id) || 0) + zone.damagePerTick;
        tracking.accumulatedDamage.set(enemy.id, accumulated);
      }
    }

    if (zone.once) tracking.ticksSinceFlush = FLUSH_INTERVAL - 1; // show a pulse's hit straight away
    flushAccumulatedDamage(tracking, enemies, zone.elementType, elements, currentTime, damageNumbers, mageProgress?.[zone.elementType]);
  }

  return { activeZones, damageNumbers };
};
