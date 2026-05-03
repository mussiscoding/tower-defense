---
date: 2026-05-02
idea: Enemies deal damage equal to their remaining health when they reach the castle
type: extension
extends: castle defense / enemy mechanics
status: idea
---

# Enemy Health-Based Damage & Castle Health Upgrades

Right now enemies that reach the castle deal a fixed amount of damage (or just 1 HP). The idea is to make enemies deal damage equal to their remaining health when they get through — so a beefy enemy that slips past your mages actually hurts. This also opens up castle max-health as a purchasable upgrade, giving players another meaningful thing to spend gold on.

## Rough shape
- Enemies that reach the castle deal damage equal to their current HP at time of arrival
- Weakening enemies on the way matters more — partial damage isn't wasted even if they get through
- Three new castle upgrade categories in the shop:
  - **Max health** — increase castle's HP pool
  - **Health regen** — passive HP recovery over time (per second or per wave)
  - **Defense** — reduce incoming damage by a percentage (e.g. 5% per purchase, stacking)
- Upgrade costs scale progressively like other upgrades
- Later waves are intentionally punishing if you neglect castle upgrades — creates real trade-off between investing in offense (mage DPS) vs defense (castle survivability)

## Open questions
- What's the starting castle health? Current value might need rebalancing
- How should each upgrade scale — flat vs percentage, diminishing returns on defense?
- Does defense stack additively (5%, 10%, 15%...) or multiplicatively? Need a cap?
- How fast should regen be — per tick, per second, per wave?
- Should there be a visual indicator showing how much damage an enemy *would* deal if it gets through?
