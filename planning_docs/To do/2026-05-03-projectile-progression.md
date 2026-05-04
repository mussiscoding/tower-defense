---
date: 2026-05-03
idea: Mages start with generic arrow, upgrade to element projectile on base skill unlock
type: extension
extends: mage progression visuals
status: idea
---

# Projectile Progression

All mages should start with a plain arrow as their projectile. When they unlock their base element skill, the projectile changes to the element-specific icon (fireball, ice shard, rock, wind slash, etc.). This gives a visible sense of progression and makes the skill unlock feel more impactful.

## Rough shape
- New mages fire a generic arrow sprite regardless of element
- On base skill purchase, swap projectile sprite to the element-specific one
- Base skill = first skill in each element's tree
- Pre-skill mages still fire element-coloured arrows (nice visual hint of their element)
- On first skill purchase, swap to the full element projectile sprite (fireball, ice shard, etc.)
- Probably keyed off whether the defender has their first skill in `purchasedSkills`
- Arrow rendering logic in `arrow.ts` or the canvas draw code would check this

## Open questions
- Do we want a brief visual flourish when the projectile upgrades for the first time?
