# Tower Defense Idle Game

A browser-based tower defense idle game with four elemental mages defending a castle from waves of enemies.

## How to Work on This Project

**Before modifying any game system, read its reference doc. After finishing, update the doc if anything changed.** This is how we compound learning and avoid repeating mistakes.

| Working on... | Read first |
|--------------|------------|
| Skills, skill effects, cooldowns | [skills.md](docs/claude/skills.md) |
| Damage, arrows, XP, targeting | [damage-pipeline.md](docs/claude/damage-pipeline.md) |
| State slices, game loop, adding entities | [state-architecture.md](docs/claude/state-architecture.md) |
| Enemy types, waves, spawning, movement | [enemies.md](docs/claude/enemies.md) |
| Upgrades, shop items, cost scaling | [upgrades-and-shop.md](docs/claude/upgrades-and-shop.md) |
| Stars, merging, tier progression | [star-system.md](docs/claude/star-system.md) |
| Visual effects, animations, particles | [visual-effects.md](docs/claude/visual-effects.md) |
| UI, layout, HUD, palette, pixel-art scale | [ui-design.md](docs/claude/ui-design.md) |
| Save/load, adding new state fields | [save-system.md](docs/claude/save-system.md) |
| Design decisions, scaling, "feel" | [design-philosophy.md](docs/claude/design-philosophy.md) |
| Changing damage, speed, wave HP or skills (balance) | [balance-baselines.md](docs/claude/balance-baselines.md) |

Each doc lists the source files it covers. If you touched one of those files, check whether the doc needs updating.

Use `/update-docs` periodically to audit all docs against the codebase and fix drift.

## Conventions

The rules we've settled on; the linked docs have the detail.

- **Pixel art at 2 screen px per art pixel**, everywhere. New effects are drawn in code (procedural renderers in `src/components/`), not sprite sheets. Each gets a local demo page in `sprite-demo/` for tuning, which is gitignored and never committed. Some older pieces aren't pixel art yet; don't copy them. ([ui-design.md](docs/claude/ui-design.md), [visual-effects.md](docs/claude/visual-effects.md))
- **The skill owns its timings; the renderer fits inside them.** Anything the game logic reads (wind-up to damage, gaps between hits, travel time, a visual's length) lives in `SKILL_BASE_VALUES` (or `GAME_TIMING`), and renderers read it or use the `duration` they're given. **Nothing imports from a renderer.** ([visual-effects.md](docs/claude/visual-effects.md), "Timings")
- **A new skill comes with:** its numbers in `SKILL_BASE_VALUES`, an upgrade with `maxPurchases` (a cooldown upgrade must never reach 0), an icon from `skill_icons.py`, XP on every damage path, and its docs updated. Something crossing the field is a sweep (`sweep.ts`), not a new entity; damage dealt every tick needs batched damage numbers. ([skills.md](docs/claude/skills.md), [damage-pipeline.md](docs/claude/damage-pipeline.md))
- **A damage skill is top five when bought, then can fall; faded skills get upgrades that bring them back**, so strong skills rotate through the game. ([design-philosophy.md](docs/claude/design-philosophy.md))
- **Upgrades are paced by price, not locked behind stars.** ([upgrades-and-shop.md](docs/claude/upgrades-and-shop.md))
- **Show numbers with `formatNumber`** (K … Q, Qi, s, S, O, N, D). ([ui-design.md](docs/claude/ui-design.md))
- **Balance checkpoints from a live game:** `python3 scripts/save-snapshot.py --held N` reads the dev save out of Chrome and prints the numbers for [balance-baselines.md](docs/claude/balance-baselines.md).
- **The pre-commit hook builds `dist/` from the whole working tree.** Don't commit while someone else has uncommitted `src/` changes (they'd be baked into the site); for docs-only commits, `--no-verify` is fine.

## Tech Stack

- **React 19** + **TypeScript 5.8** + **Vite 7**
- **State Management:** Ref-based sliced state (CoreState, EntityState, TrackingState, VisualEffects)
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
├── components/           # React UI components (GameArea.tsx is the game loop)
├── data/                 # Game configuration (skills, upgrades, elements, achievements)
│   └── skillEffects/     # Individual skill effect implementations
├── types/                # GameState.ts (entity types), GameStateSlices.ts (state slices)
├── hooks/                # useGameStateRef.ts (ref-based state management)
├── utils/
│   ├── gameLogic/        # Modular game mechanics (enemy, defender, arrow, targeting, etc.)
│   ├── saveSystem.ts     # localStorage serialization
│   ├── skillUtils.ts     # Skill purchasing, state queries
│   ├── skills.ts         # Skill value calculations
│   ├── starSystem.ts     # Star/tier system, merge costs, damage multipliers
│   └── initialState.ts   # Initial game state creation
├── constants/            # Dimensions, timing, colors
└── assets/               # Sprites (enemies/, effects/, mages/)
```

## Planning Docs

- `planning_docs/In progress/` - Active work (bugs, features)
- `planning_docs/Completed/` - Finished features
- `planning_docs/To do/` - Future work

See `planning_docs/In progress/known-bugs.md` for current bug list.

## Host access (maintainer-only)

The maintainer keeps host/SSH details in `../SERVER.md`, a personal file living one level above this repo on their machine. It's not part of the project and won't exist for collaborators or CI — ignore this section if that file isn't present.
