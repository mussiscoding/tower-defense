# Tower Defense Idle

A browser-based tower defense idle game built with React, TypeScript, and Vite. Four elemental mages defend a castle from endless waves of enemies, gaining XP, leveling up, and unlocking skills.

## Getting Started

```bash
nvm use          # Node 20 (see .nvmrc)
npm install
npm run dev      # http://localhost:5173
```

## Other Commands

```bash
npm run build    # TypeScript check + production build
npm run lint     # ESLint
npm run preview  # Preview production build
```

## How It Works

- **Game loop** runs at 50ms ticks in `src/components/GameArea.tsx`
- **State** is ref-based (not Redux/Context), split into 4 slices: Core, Entity, Tracking, VisualEffects
- **Saves** automatically to localStorage every 5 seconds
- **Skills** are data-driven via `src/data/allSkills.ts` with effect handlers in `src/data/skillEffects/`

## Elements

| Element | Identity | Speed |
|---------|----------|-------|
| Fire | Chain/spread damage | Fast |
| Ice | Slow/freeze control | Medium |
| Earth | AoE/splash/nature | Slow |
| Air | Speed/crits/force | Very fast |

## Progression

Mages gain XP from damage dealt, level up to unlock skills, and can be merged (star system) for exponential damage scaling.

## Project Structure

```
src/
├── components/    # React UI + game loop
├── data/          # Game config, skill definitions, achievements
├── types/         # TypeScript interfaces
├── utils/         # Game logic, save system, skill calculations
├── constants/     # Dimensions, timing, colors
└── assets/        # Sprites
```

See `CLAUDE.md` for detailed architecture, file-by-file breakdown, and game mechanics documentation.
