---
date: 2026-05-10
idea: Make slow effects stack multiplicatively instead of highest-wins
type: extension
extends: ice element slow system
status: idea
---

# Multiplicative Slow Stacking

Currently when multiple slows overlap (Ice Shots 5%, Blizzard 40%, Snow Bank 50%), only the strongest one applies. This makes Ice Shots basically invisible whenever a zone is active. Multiplicative stacking would make each source matter and reward having multiple slows layered.

## Rough shape
- Replace single `slowEffect`/`slowEndTime` with an array of active slow sources (keyed by source name to avoid duplicates)
- Movement code multiplies all active slows together: `0.95 * 0.60 * 0.50 = 0.285` (71.5% combined slow)
- Probably needs a cap (e.g. max 80% total slow) so enemies don't freeze without permafrost
- Each source manages its own duration independently

## Open questions
- What cap feels right? 80%? 90%? Or no cap and just balance the numbers?
- Should Ice Shots slow % be buffed if it actually stacks now? 5% multiplicative is still tiny
- Does this make the ice element too strong overall, or does it just make Ice Shots feel relevant?
- Would this change how the Permafrost freeze duration upgrade feels (since enemies are already very slow before freeze)?
