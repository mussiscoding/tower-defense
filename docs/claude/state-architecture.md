# State Architecture

**Covers:** `src/types/GameStateSlices.ts`, `src/types/GameState.ts`, `src/hooks/useGameStateRef.ts`, `src/components/GameArea.tsx` (game loop)

## The 4 State Slices

State is split into 4 slices, each with different persistence behavior:

### CoreState — Persistent, saved to localStorage
```typescript
gold, castleHealth, maxCastleHealth, timeSurvived, clickDamage, difficultyLevel,
isPaused, lastSave,
purchases: Record<string, number>,     // Skills + upgrades purchase counts
elements: Record<ElementType, ElementData>,  // Level, XP, stats per element
mageProgress: Record<ElementType, MageProgress>,  // Stars, tier
achievements: Record<string, number>,  // ID -> unlock timestamp (0 = locked)
// Lifetime counters:
totalEnemiesKilled, totalGoldSpent, totalGoldEarned, totalMerges,
totalPowerUpsCollected, totalCriticalHits, totalCastleDeaths,
collectedPowerUpTypes: string[],
activePowerUps: ActivePowerUp[],
guardianMilestonesDefeated: number[],
shownTooltips: string[],   // Intro-tooltip IDs the player has dismissed
sameLevelSince: number,    // timeSurvived value at last difficulty change (reminder cadence)
```

### EntityState — Game objects, cleared on reset
```typescript
enemies: Enemy[],
pendingEnemies: Enemy[],       // Waiting to spawn (staggered)
defenders: Defender[],          // The mages: one per element, plus any Mirror Image copies (`mirror`, never saved)
arrows: Arrow[],
vortexes: VortexData[],
tornados: TornadoData[],
snowBanks: SnowBankData[],
sweeps: SweepData[],           // Fronts crossing the field (Gust, Rolling Boulder, Snowball, Phoenix)
iceWalls: IceWallData[],       // Ice Walls blocking enemies until they shatter
golems: GolemData[],           // Golems walking to enemies and punching them
dragons: DragonData[],         // Dragons making one pass across the field, breathing fire
echo: EchoState,               // Echo's window and the casts queued to repeat (not saved)
iceLens: IceLensState,         // Ice Lens's window and its split glints (not saved)
frozenDead: ThrallData[],      // Frozen Dead thralls (not saved)
castleRebuild?: CastleRebuild, // the castle falling and being rebuilt; the game holds still meanwhile (not saved)
phoenix: PhoenixData | null,   // the Phoenix egg cycle while Phoenix is owned (not saved)
aoeZones: AoeZoneData[],
landMines: LandMineData[],
attackSpeedBuff?: AttackSpeedBuff,
spawnedPowerUp: SpawnedPowerUp | null,
```

### TrackingState — Targeting & cooldown data
```typescript
predictedArrowDamage: Map<string, number>,  // Enemy ID -> in-flight damage
globalSkillCooldowns: Record<string, number>,  // Skill ID -> ready_at timestamp
```

### VisualEffects — Ephemeral, NOT saved
```typescript
goldPopups, xpPopups, floatingTexts, damageNumbers,
skillVisuals, coneEffects,
levelUpAnimations, upgradeAnimations, mergeAnimations,
lightningBolts: LightningBoltData[],
achievementQueue: string[],
```

## Ref-Based State Management (`useGameStateRef.ts`)

```typescript
interface GameStateRefHandle<T> {
  getState: () => T;
  setState: (updater: T | ((prev: T) => T)) => void;
  triggerRender: () => void;
  stateRef: React.MutableRefObject<T>;
}
```

**Key pattern:** State lives in `useRef`, NOT React state. The game loop mutates `stateRef.current` directly every 50ms. `triggerRender()` uses a dummy state setter to force React re-render only when needed (once per tick, at the end).

This avoids React re-rendering on every mutation during a tick.

## Game Loop Order (`GameArea.tsx`, 50ms tick)

1. Compute power-up multipliers (gold, attack speed, damage)
2. Expire power-ups, try spawning new one
3. Increment `timeSurvived` (every 1s)
4. Spawn new wave (every 3s) → add to `pendingEnemies`
5. Move pending → active enemies (when spawn time reached)
6. Clean up expired vortex effects on enemies
7. Move enemies (apply speed/slow/freeze/vortex pull)
8. Snapshot bonded health (for Fatal Bonds)
9. **Defender attacks** → `updateDefenders()` (fires `onAttack`, `onIdle`)
10. **Global skills** → `processGlobalSkills()` (fires `onGlobalCast`)
11. Process tornados, snow banks, AOE zones, land mines (zone damage)
12. Process madness (maddened enemies)
13. **Arrow impacts** → `processArrowImpacts()` (fires `onHit`, `onEnemyDeath`)
14. Check level-ups, create level-up animations
15. Handle arrow kills + achievements
16. Handle splash/zone kills + achievements
17. Fatal Bonds damage sharing
18. Remove dead enemies, add slime children
19. Castle damage check (reset if destroyed)
20. Update all state slices
21. Push visual effects
22. Cleanup expired visuals (every 200ms)
23. Check state-based achievements (every 1s)
24. Auto-save (every 5s)
25. `triggerRender()`

## Key Types (`GameState.ts`)

### Enemy
Core fields: `id, x, y, health, maxHealth, speed, goldValue, enemyType`
Effect fields: `slowEffect, slowEndTime, freezeUntil, permafrostCount, vortexEffect, madness, bondGroupId, carried`

### Defender
Core fields: `id, type, x, y, damage, attackSpeed, range, lastAttack, level, cost`
Skill fields: `skillCooldowns, attackCount, madnessStacks`

### Arrow
Core fields: `id, startX/Y, endX/Y, startTime, duration, targetEnemyId, elementType, sourceDefenderId`
Skill fields: `onHitEffects, damageOverride, bounceCount`

### ElementData
`level, xp, totalDamage, baseStats: { damage, attackSpeed, range }, abilities`

## ID Generation
Format: `{type}_{timestamp}_{randomstring}`
Example: `enemy_1692302400000_abc123def`

## Adding a New Entity Type

1. Define the type in `GameState.ts`
2. Add the array to `EntityState` in `GameStateSlices.ts`
3. Add processing logic in `GameArea.tsx` game loop (correct position in order)
4. Add cleanup logic for expiry
5. Add to save system if it should persist (most entities don't — only enemies and defenders)
6. Add rendering in `GameArea.tsx` JSX
7. Create a visual component if needed

## Don't Do This

- **Don't use React state for game data** — use the ref-based system. React state causes re-renders every mutation.
- **Don't forget to add new entity arrays to the game loop cleanup** — leaked entities accumulate forever
- **Don't assume render happens after every state change** — it happens once at the end of each tick
- **Don't read stale state from closures** — always use `stateRef.current` in the game loop, not captured variables
