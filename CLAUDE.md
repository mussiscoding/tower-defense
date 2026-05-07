# Tower Defense Idle Game

A browser-based tower defense idle game with four elemental mages defending a castle from waves of enemies.

## Tech Stack

- **React 19** + **TypeScript 5.8** + **Vite 7**
- **State Management:** Ref-based sliced state (CoreState, EntityState, TrackingState, VisualEffects) in App.tsx
- **Persistence:** Browser localStorage
- **Node Version:** 20 (see `.nvmrc`)

## Commands

```bash
npm run dev      # Development server with HMR
npm run build    # TypeScript check + production build
npm run lint     # ESLint
npm run preview  # Preview production build
```

## Directory Structure

```
src/
├── components/           # React UI components
│   ├── GameArea.tsx      # Main game canvas & game loop (50ms tick)
│   ├── GameSidebar.tsx   # Shop interface, purchases
│   ├── GameHeader.tsx    # Gold/health/time display, pause/reset
│   ├── Mages.tsx         # Element mage management, skill trees, star/merge UI
│   ├── SkillsRow.tsx     # Skill UI and purchase logic
│   ├── Enemy.tsx / EnemySprite.tsx  # Enemy rendering with sprite animations
│   ├── Defender.tsx      # Defender/mage rendering
│   ├── Arrow.tsx         # Projectile rendering
│   ├── AchievementGrid.tsx / AchievementPopup.tsx  # Achievement system UI
│   ├── ActiveBuffsHUD.tsx  # Power-up buff display
│   └── [Effect components] # TornadoEffect, VortexEffect, SnowBankEffect,
│                           # LandMineEffect, AoeZoneEffect, SplashEffect,
│                           # ConeEffect, IceBlockEffect, etc.
├── data/                 # Game configuration
│   ├── elements.ts       # Element stats, XP/level formulas, damage calculation
│   ├── defenders.ts      # Defender configs linked to elements
│   ├── allSkills.ts      # Centralized skill definitions & base values
│   ├── skillEffects/     # Individual skill effect implementations
│   ├── upgrades.ts       # Purchasable stat upgrades
│   ├── shopItems.ts      # Shop item definitions
│   ├── achievements.ts   # Achievement definitions
│   └── powerups.ts       # Power-up definitions
├── types/
│   ├── GameState.ts      # Core types: Enemy, Defender, Arrow, Skill, etc.
│   └── GameStateSlices.ts # Sliced state: CoreState, EntityState, TrackingState, VisualEffects
├── hooks/
│   └── useGameStateRef.ts # Ref-based state management hook
├── utils/
│   ├── gameLogic/        # Modular game mechanics
│   │   ├── enemy.ts      # Spawning, movement, damage, death
│   │   ├── defender.ts   # Attack logic, cooldowns, targeting
│   │   ├── arrow.ts      # Arrow creation, flight, impact
│   │   ├── targeting.ts  # Nearest enemy, splash optimization
│   │   ├── waveGenerator.ts  # Difficulty-based wave composition
│   │   ├── globalSkills.ts   # Global skill cooldown management
│   │   ├── landMine.ts   # Land mine placement & detonation
│   │   ├── tornado.ts    # Tornado movement & damage
│   │   ├── snowBank.ts   # Snow bank slow zones
│   │   ├── aoeZone.ts    # AOE zone effects (blizzard, firestorm)
│   │   ├── powerups.ts   # Power-up spawning & collection
│   │   ├── damageFlush.ts # Batched damage application
│   │   ├── mutations.ts  # XP granting, level-ups, stat recalculation
│   │   └── gameState.ts  # State management helpers
│   ├── saveSystem.ts     # localStorage serialization
│   ├── skillUtils.ts     # Skill purchasing, state queries
│   ├── skills.ts         # Skill value calculations
│   ├── starSystem.ts     # Star/tier system, merge costs, damage multipliers
│   ├── achievementUtils.ts # Achievement checking & unlocking
│   └── initialState.ts   # Initial game state creation
├── constants/
│   ├── gameDimensions.ts # Game area size, mage positions
│   ├── gameTiming.ts     # Tick rate (50ms), wave/save intervals
│   └── elementColors.ts  # Element color palette
└── assets/               # Sprites (enemies/, effects/, mages/)
```

## Game Mechanics

### Elements
| Element | Base Damage | Speed | Base Ability |
|---------|-------------|-------|--------------|
| Fire | 9 | 0.45 | (abilities via skills) |
| Ice | 8 | 0.50 | (abilities via skills) |
| Earth | 15 | 0.25 | (abilities via skills) |
| Air | 5 | 0.75 | Burst shots (2x attack, 8s cooldown) |

### Enemy Types
Defined in `GameState.ts`: `"goblin" | "giant" | "beast" | "slime" | "slime_child"`
Unlocked by difficulty level (see `waveGenerator.ts` ENEMY_TYPE_TABLE).

### Progression
- **Star/Tier system:** Mages have stars (1-5 per tier) across 10 tiers (initiate → archon, 50 max stars)
- **Merge system:** Combine two same-star mages to advance. Cost: `100 * 4^totalStars`
- **Damage multiplier:** `3^(totalStars - 1)` (1 star = 1x, 2 stars = 3x, 3 stars = 9x)
- **XP:** 1 XP per damage dealt per element
- **Level formula:** `400 * 1.5^(level-1)` XP for next level (cap: 99)
- **Stat scaling:** +5% compound base damage per level

### Skills System
Skills have event handlers:
- `onAttack` - When defender attacks (receives defender, target, context)
- `onHit` - When arrow hits enemy (receives enemy, damage, context)
- `onEnemyDeath` - When enemy dies (receives enemy, context)
- `onGlobalCast` - For global skills on cooldown (no defender, receives context)
- `onIdle` - When defender has no enemies in range (receives defender, context)
- `canCast` - Optional guard to prevent casting (receives defender, context)

Skill categories: `"attack_modifier" | "active" | "spell"`

Active/spell skills have cooldowns. Global skills fire on their own cooldown independent of defenders. Per-defender actives use `defender.skillCooldowns` map.

### Targeting
- **Predicted damage tracking:** Maps store predicted arrow damage per enemy to prevent overkilling
- **Smart splash:** Earth defenders can target for max splash damage

## Key Patterns

### State Architecture
Game state is split into 4 slices:
- `CoreState` - Persistent (gold, purchases, elements, mageProgress, achievements, stats)
- `EntityState` - Game objects (enemies, defenders, arrows, vortexes, tornados, snowBanks, aoeZones, landMines, etc.)
- `TrackingState` - Targeting logic (predictedArrowDamage, globalSkillCooldowns)
- `VisualEffects` - Ephemeral UI (popups, animations, damage numbers)

### ID Generation
Format: `{type}_{timestamp}_{randomstring}`
Example: `enemy_1692302400000_abc123def`

### Element Type
```typescript
type ElementType = "fire" | "ice" | "earth" | "air"
```

### Save System
- Auto-saves every 5 seconds to localStorage key `"towerDefenseSave"`
- Maps/Sets converted to arrays for JSON serialization

## Planning Docs

- `planning_docs/In progress/` - Active work (bugs, features)
- `planning_docs/Completed/` - Finished features
- `planning_docs/To do/` - Future work

See `planning_docs/In progress/known-bugs.md` for current bug list.

## TODOs in Code

1. **Lightning bolt visual effect** - `src/data/skillEffects/fireLightningBoltGlobalCast.ts:28`
   - Add visual lightning bolt effect when skill fires

## Known Bugs (Priority Order)

### Medium
- **Lightning bolt multi-hit** - Appears to hit multiple enemies (direct health mutation issue)

### Low (Polish)
- **Enemy overlay positioning** - Different effects need different manual offsets

## Dev Tips

- Starting gold is 50g
- Pause/reset/gold cheat buttons in GameHeader
- Console logs show skill activations
