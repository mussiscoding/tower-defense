---
date: 2026-05-11
idea: Visual feedback and animation when the castle is destroyed
type: extension
extends: castle health / game feel
status: idea
---

# Castle Death Animation

Right now when the castle dies everything just silently resets — HP refills, gold halves, enemies vanish. The player gets no visual feedback that something bad happened. We need an actual death moment so the player understands the penalty and feels the consequence.

## Rough shape
- Gold draining animation — the gold counter visibly ticks down from current to half, like coins spilling out
- Some kind of castle hit/crumble/shake effect on the castle sprite
- Unclear what should happen to enemies visually — do they fade? Celebrate? Just vanish? Needs thought.
- Brief pause or slowdown before the reset so the player can register what happened
- Maybe a text overlay: "Castle Destroyed! Lost 50% gold" or similar

## Open questions
- How long should the death sequence last before gameplay resumes? 1-2 seconds?
- Should the game pause during the animation or keep ticking?
- What happens to enemies on screen — instant clear looks jarring, but animating them all out is complex
- Should this tie into the intro tooltips idea? First death could explain "enemies deal damage equal to their remaining HP"
