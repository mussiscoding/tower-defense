---
date: 2026-05-08
idea: Guardian enemies every 5 levels with massive HP
type: extension
extends: enemy types / wave generator
status: idea
---

# Guardian Enemies

When the player increases their difficulty level to a multiple of 5 for the first time, a guardian spawns — a single beefy enemy with HP equivalent to an entire wave or two. Since difficulty is user-initiated, this becomes a deliberate challenge moment: "am I ready to take on the next guardian?" Gives single-target abilities a reason to exist alongside splash/AOE builds.

## Rough shape
- Guardian spawns when the user pushes difficulty to a new multiple of 5 (5, 10, 15, 20...)
- Only triggers the first time that level is reached (not on revisits)
- HP scaled to roughly 1-2x the total HP of a normal wave at that difficulty
- Probably spawns alone or with minimal escort so the focus is on burning it down
- Could have visual distinction — larger sprite, health bar, maybe a name
- Single-target skills like lightning bolt, high-damage earth hits, and air burst become more valuable
- Could drop bonus gold or trigger a special reward on death
- Fire lightning bolt (%-based damage) would need a cap vs guardians to prevent one-shotting them — otherwise the whole point of a tanky enemy is bypassed

- Maybe guardians could gate unlocks (skills, upgrades) — e.g. "kill the level 25 guardian to unlock X". Not sure there's anything interesting enough to gate right now, and might overcomplicate a simple game, but worth keeping in mind if progression needs more structure later

## Open questions
- Should guardians have any special abilities (damage resistance, regen, shields)?
- Do they replace a normal wave or appear as an extra wave?
- How does their HP scale with difficulty — linear with wave HP or slightly ahead of it?
- Should they move slower than normal enemies to give more time to DPS?
- Any interaction with the star/tier system — do guardians scale differently?
