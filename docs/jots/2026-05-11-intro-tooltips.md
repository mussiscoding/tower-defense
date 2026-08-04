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
- Tooltip 1: "Click on an enemy to damage them!" — triggers on first game start, before the player has done anything. Points at the play area / first enemy.
- Tooltip 2: "Buy your first mage!" — triggers when the player has enough gold but no mages yet. Points at the mage shop.
- Tooltip 3: "Mages of different elements have different abilities" — triggers after the player buys their first mage. Points at the F/I/E/A element nav buttons in the sidebar.
- Tooltip 4: "Buy your first upgrade!" — triggers when the player has at least one mage and enough gold for a cheap upgrade but hasn't bought one yet. Points at the upgrades panel.
- Tooltip 5: "Increase the level for more gold (and tougher enemies!)" — triggers after the player has mages running and has been on difficulty 1 for a while (or after first few waves cleared easily).
- Tooltip 6: "If your castle dies, all is not lost — but you'll lose most of your remaining gold in rebuilding it." — triggers *before* the castle dies for the first time, when castle HP drops below some low threshold. Gives the player a chance to react.
- Tooltip 7 (repeatable, no reward): "Remember to keep pushing levels to earn more gold." — fires after the player has stayed on the same difficulty level for ~20 waves (~60s). Reset counter on level change or on dismissal. Unlike the others, this one is a recurring nudge, not one-shot.
- Simple dismissable popups, not blocking gameplay
- Track which tips have been shown so they don't repeat (persist in save data)
- Keep the set focused — resist the urge to tooltip everything

## Decisions
- Tooltip 5 (level up) trigger: time/waves on difficulty 1 — long enough that a player who already levels up naturally will skip it.
- Tooltip 6 (castle warning) trigger: fixed time point (~2 min in), *not* tied to castle HP (by the time the castle takes damage it's usually too late to react). Must not fire at the same time as tooltip 5.
- Positioning: floating near the relevant UI element so the tip visibly points at where to click.
- Dismissal: require click to close. Reward the player with **+100g** for closing — learning should pay.
- Persist "shown" state in save data so tips don't repeat across sessions.
