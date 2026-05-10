---
date: 2026-05-08
idea: Full dev tools panel for faster skill/feature testing
type: extension
extends: dev mode / testing workflow
status: idea
---

# Dev Tools Suite

Right now testing a new skill is painful — we often have to drop it to level 1, and some skills reset the game entirely. It takes way too long to get into a state where you can actually try things out. We need a proper dev tools panel with controls that wouldn't exist in the real game but make development way faster.

## Rough shape
- Expandable dev panel (beyond the current +1M gold button)
- Set mage level directly (jump any element to any level 1-99)
- Add arbitrary gold (already have +1M, maybe a free-form input)
- Remove individual mages (not possible in normal gameplay)
- Grant/revoke specific skills to test them in isolation
- Set difficulty level directly
- Maybe: spawn specific enemy types on demand
- Maybe: toggle invincibility / infinite health
- Spawn wave button — trigger a wave on demand instead of waiting

## Open questions
- Collapsible sidebar for the dev panel
- Any risk of dev tool state leaking into save files?
