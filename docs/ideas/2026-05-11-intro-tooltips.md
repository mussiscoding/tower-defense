---
date: 2026-05-11
idea: Intro tooltips to guide new players through first actions
type: extension
extends: tutorial / onboarding
status: idea
---

# Intro Tooltips

New players don't know what to do first. A couple of contextual tooltips pointing them toward the two most important early actions would smooth out the start without needing a full tutorial system.

## Rough shape
- Tooltip 1: "Buy your first mage!" — triggers when the player has enough gold but no mages yet. Points at the mage shop.
- Tooltip 2: "Increase the level for tougher enemies and more gold!" — triggers after the player has mages running and has been on difficulty 1 for a while (or after first few waves cleared easily).
- Simple dismissable popups, not blocking gameplay
- Track which tips have been shown so they don't repeat (persist in save data)
- Keep it to just these two for now — resist the urge to tooltip everything

## Open questions
- What triggers tooltip 2 exactly? Gold threshold? Wave count? Time on difficulty 1?
- Positioning — floating near the relevant UI element, or a fixed banner?
- Auto-dismiss after X seconds, or require click to close?
