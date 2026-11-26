---
date: 2026-11-26
idea: Make the game keep playing (or fairly account for time) when the tab is hidden or closed
type: extension
extends: game loop, save system, economy
status: idea — important, no settled plan yet
---

# Offline and Background Play

For an idle game, it barely runs when you're not looking at it.

## What happens today

- The loop (`GameArea.tsx`) is a `setInterval` at 50ms that advances one fixed tick per firing, with no notion of real elapsed time.
- Browsers throttle background-tab timers: about once a second (game runs ~20x slower), and after ~5 minutes hidden about once a minute (~1200x slower). Minimised windows and a sleeping laptop are the same.
- Nothing catches up on return, and a closed tab earns nothing.
- Some timers use the real clock (`Date.now()`: power-up and buff durations, effects) while the game crawls, so e.g. a gold power-up runs out in a background tab having earned almost nothing.

## The hard part: being fair

Paying out "gold per second while away" is the usual idle-game answer, but it has to respect what would really have happened. If you set a level higher than your mages can hold and leave, you should come back to a castle that fell repeatedly (each fall halves gold, resets the castle, keeps the level; there's no castle regen) — not to a pile of high-level gold.

Modelling it from stats doesn't work: at higher levels the skills (chains, splash, slows, zones…) do most of the damage, not mage arrow DPS.

## Ideas so far (none chosen)

- **Measure, don't model.** Record what the live game actually did at the current setup (gold/sec, whether you're holding) and extrapolate that over the time away, capped (e.g. 8h), maybe discounted.
  - Castle HP loss alone is a bad signal: it lags. After jumping up 10 levels nothing reaches the castle for a while, so "jump and switch tab" would look safe.
  - Possible fixes: only count *settled* time (setup unchanged for a field-crossing plus a margin; no settled sample → no offline earnings), and watch the field's enemy-HP backlog as a leading signal (flat = holding, climbing = losing).
  - Doesn't capture mages levelling up while away.
- **Simulate.** On return, run a few minutes of real game at the current setup, fast and headless, see what happens, extrapolate. Faithful (skills, lag, everything), but needs a game clock threaded through all the `Date.now()` reads first. That same refactor would let a background tab catch up properly by running missed ticks.
- Smaller bits whatever the approach: pause power-up/buff timers while hidden; a "While you were away…" summary on return (gold earned, times the castle fell).

## Open questions

- Which approach, or a mix (simulate short absences, extrapolate long ones)?
- Payout rate, cap, minimum sample.
- Should XP / mage levels accrue offline too?
