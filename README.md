# Tower Defense Idle

A browser-based tower defense idle game built with React, TypeScript, and Vite. Four elemental mages defend a castle from endless waves of enemies, gaining XP, leveling up, and unlocking skills.

This is also a greenfield exploration of **AI-assisted development practices** — figuring out what patterns actually work when building a real project with AI as a primary collaborator, not just a code generator.

## Getting Started

```bash
nvm use          # Node 20 (see .nvmrc)
npm install
npm run dev      # http://localhost:5173
```

Other commands: `npm run build` (typecheck + build), `npm run lint`, `npm run preview`.

## AI-Assisted Development

### The Problem

AI tools are good at writing code but bad at remembering context across sessions. Without structure, every conversation starts from scratch — the AI re-reads files, makes the same wrong assumptions, and repeats mistakes it made last week.

### The Approach: Compound Learning

The core idea is that **knowledge earned during development should persist and accumulate**, not evaporate between sessions. We do this through curated reference docs that the AI reads before working and updates after finishing.

**Reference docs** (`docs/claude/`) describe each game system — not auto-generated, but written and refined through actual development. Each doc captures:
- How the system works (types, flows, key functions)
- Which source files it covers
- Invariants that must hold
- A "Don't Do This" section encoding real mistakes we've made

**The workflow rule** (in `CLAUDE.md`): before modifying a system, read its reference doc. After finishing, update the doc if anything changed. This means docs stay accurate and mistakes get encoded once, not repeated.

**Periodic audits** via `/update-docs` catch drift between docs and code when incremental updates slip through.

The result is that session 50 is meaningfully better than session 1 — not because the AI model improved, but because the accumulated context is richer and the known pitfalls are documented.

### Reference Docs

| Doc | Covers |
|-----|--------|
| [design-philosophy.md](docs/claude/design-philosophy.md) | Scaling principles, game speed, "player must feel it" rule |
| [skills.md](docs/claude/skills.md) | Skill handlers, categories, cooldowns, adding new skills |
| [damage-pipeline.md](docs/claude/damage-pipeline.md) | Full damage flow, XP, targeting, reference damage table |
| [state-architecture.md](docs/claude/state-architecture.md) | 4 state slices, ref pattern, game loop order |
| [enemies.md](docs/claude/enemies.md) | Enemy types, wave generation, movement, death |
| [upgrades-and-shop.md](docs/claude/upgrades-and-shop.md) | Upgrade definitions, cost formulas, star requirements |
| [star-system.md](docs/claude/star-system.md) | Star/tier progression, merge math, damage multipliers |
| [visual-effects.md](docs/claude/visual-effects.md) | Two-tier effect system, components, cleanup |
| [save-system.md](docs/claude/save-system.md) | Persistence, migration, adding new state |

### Planning Workflow

Features flow through a structured pipeline:

1. **Idea** — captured quickly via `/jot` into `docs/ideas/`. Rough shape, open questions, no commitment.
2. **Brainstorm** — if an idea has legs, it gets explored in `docs/brainstorms/`. Requirements, approaches, design discussion.
3. **Plan** — concrete implementation plan in `planning_docs/To do/`. Steps, files to modify, edge cases.
4. **In Progress** — moved to `planning_docs/In progress/` when work starts. Includes `known-bugs.md` for the active bug list.
5. **Completed** — moved to `planning_docs/Completed/` when done. Serves as a record of what was built and why.

This isn't bureaucracy — it's context. When the AI picks up a feature, the brainstorm and plan docs give it the "why" alongside the "what", which leads to better decisions than just "build X".

## Project Structure

```
src/
├── components/    # React UI + game loop
├── data/          # Game config, skill definitions, achievements
│   └── skillEffects/  # Individual skill effect handlers
├── types/         # TypeScript interfaces
├── utils/         # Game logic, save system, skill calculations
│   └── gameLogic/     # Modular mechanics (enemy, defender, arrow, etc.)
├── constants/     # Dimensions, timing, colors
└── assets/        # Sprites

docs/
├── claude/        # AI reference docs (system descriptions, invariants, pitfalls)
├── ideas/         # Quick idea captures
├── brainstorms/   # Explored ideas
└── plans/         # Detailed implementation plans

planning_docs/
├── To do/         # Planned work
├── In progress/   # Active work + known bugs
└── Completed/     # Done
```

See `CLAUDE.md` for the working guide used during development.
