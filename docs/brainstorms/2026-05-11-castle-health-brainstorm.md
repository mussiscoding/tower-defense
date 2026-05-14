---
date: 2026-05-11
topic: Enemy damage & castle health system
status: brainstorm
---

# Enemy Damage & Castle Health System

## What We're Building

Enemies deal damage equal to their remaining HP when they reach the castle. This replaces the current flat 5 damage per enemy, making partial damage meaningful — weakening an enemy on the way matters even if it gets through.

Castle HP becomes a real progression axis with purchasable upgrades in the General shop section.

## Why This Approach

- **Remaining HP as damage** makes every hit on a passing enemy matter. A goblin you chipped to 10% HP barely scratches the castle; one that sneaks through untouched hurts.
- **Exponential HP upgrades** are the only option that works — enemy HP scales exponentially, so castle HP must too. Flat increases become meaningless within a few difficulty levels.
- **Risk/reward tension** — gold spent on castle HP is gold NOT spent on mages, stars, or skills. Players who invest heavily in offense can skip HP upgrades but risk getting wiped by a single leak. This is the interesting decision.

## Key Decisions

- **Damage formula:** Enemy deals its current (remaining) HP as damage to the castle when it reaches x <= CASTLE_WIDTH
- **Starting castle HP:** 500+ (forgiving early game, lets players learn before HP pressure kicks in)
- **HP upgrade scaling:** Exponential — both the HP gained per purchase AND the cost scale exponentially. The exact curve needs to be derived from the gold economy and enemy HP at each difficulty stage, not picked arbitrarily.
- **Regen:** Not in scope for now. Can add later if needed.
- **Defense:** Not in scope for now. Keep it simple — one castle upgrade type.
- **Shop location:** Castle HP upgrade goes in the General section (alongside Empower Click)

## Current State (for reference)

- Castle HP: 100, hardcoded
- Enemy damage: flat 5 per enemy reaching castle (`enemy.ts:104`)
- Castle health display: hardcoded "/ 100" (`GameHeader.tsx:51`)
- General shop: only has Empower Click currently
- No maxCastleHealth tracked — just `castleHealth: number` in CoreState

## What Needs to Change

- `damageCastle()` in `enemy.ts` — sum remaining HP of enemies at castle instead of `count * 5`
- Add `maxCastleHealth` to CoreState (for display and upgrade tracking)
- Starting values: `castleHealth: 500`, `maxCastleHealth: 500` (or whatever tuned value)
- New shop item in General section: Max HP upgrade
- `GameHeader.tsx` — display `castleHealth / maxCastleHealth` dynamically
- Castle reset on wave wipe should reset to `maxCastleHealth`
- Cost/value curves need to be matched to gold income and enemy HP at each difficulty bracket

## Open Questions

- What HP multiplier per purchase? (2x? 1.5x? Needs economy analysis)
- What base cost for first HP upgrade? (Needs to fit early gold income)
- Visual: show incoming damage preview on enemies near the castle?

## Parked for Later

- Regen upgrade (separate purchase, needs its own scaling)
- Defense/damage reduction upgrade

