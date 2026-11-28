---
date: 2026-11-26
topic: Filling the empty skill slots (L45-L85)
status: brainstorm
---

# Filling the Skill Gaps

13 of the 40 skill slots are empty placeholders (plus earth L55, which doesn't exist yet). This captures the ideas we liked, where they might go, and what's still open.

## Where we are

| Level | Fire | Ice | Earth | Air |
|---|---|---|---|---|
| 5 | Flame Chain | Ice Shots | Rubble | Flurry |
| 10 | Ring of Fire | Permafrost | Spore Traps | Critical Hit Chance (weak) |
| 15 | Flame Burst | Blizzard | Smart Targeting (weak) | Attack Speed Buff |
| 25 | Chain Reaction | Shatter | Vine Whip | Vortex |
| 35 | Fatal Bonds | Snow Bank | Rockfall | Tornado |
| 45 | Lightning Bolt | Absolute Zero | Earthquake | **gap** |
| 55 | Firestorm | **gap** | **gap (no slot)** | **gap** |
| 65 | Flame Column | **gap** | **gap** | Madness |
| 75 | **gap** | **gap** | Corpse Bloom | **gap** |
| 85 | **gap** | **gap** | **gap** | **gap** |

## Ideas we liked

### Air — Gust (built: air L45)
Every ~20s a wall of wind sweeps the field and shoves every enemy back (~60px), dealing a little damage. Small damage because it hits everything. The first knockback in the game; air owns pushback.
- Visual: wind streaks sweeping left to right across the whole field, enemies sliding back.

### Air — Mirror Image (built: air L75, full-damage copies)
The air mage splits: a second air mage appears for ~30s on a ~180s cooldown. It's a full copy: it attacks, casts Flurry, charges Madness, everything the air mage has.
- Upgrade: more copies, 1 → 2 → 3 — a temporary army of air mages.
- If too strong, copies deal reduced damage (e.g. 30-50%).
- Fits now we're down to one mage per element: it's the one skill that gives you more mages.
- Build note: a copy is a temporary second air `Defender` with an expiry; per-defender skills (Flurry, Madness charges) would work for it automatically. Needs a spot on the wall that doesn't clash with the other mages.

### Air — Wind Blade (built: air L85, crit-gated)
Air hits slice through enemies below X% HP. The problem: a small threshold (15%) barely changes hits-to-kill; a big one (40%) kills everything. Options:
- Accept it's overpowered and make it the L85 capstone.
- Tie it to crits: only crits execute (below ~40-50%), so crit chance limits it and it makes the L10 crit skill matter.

### Ice — Snowball (built: ice L55)
The ice mage throws a snowball that starts small and grows as it rolls out across the field, ending at the forest edge covering a quarter to a third of the field's height. Everything it passes is slowed and damaged — effectively a widening cone of damage over time.
- Hits only as it passes; no lingering trail.
- Similar shape to Dragon Slave (below); keep the two looking different.

### Ice — Ice Wall (built: ice L65)
A crystal wall rises across the field. Enemies stop at it and hack through its HP, so a crowd builds up behind it — great for splash, Ring of Fire, Rockfall.
- No enemy attack animations exist; chipping can be shown on the wall (cracks spreading, shards flying) rather than the enemies.
- Wall HP should scale with the current wave so it holds a predictable time (e.g. ~5s) at any level; one enemy alone shouldn't break it in time.

### Earth — Golem (built: earth L85)
A stone golem walks out from the wall and punches enemies. Doesn't need to block them, but definitely punches. The first allied unit on the field.

### Earth — Rolling Boulder (built: earth L55, stun only, no knockback)
A huge boulder rolls from the wall across the field, damaging and **stunning** what it hits. The stun is what makes it different from Vine Whip (also a straight line): stunned enemies stop and get the classic three stars circling their heads.
- Stun is mechanically like a freeze (enemy stops) but reads completely differently.
- Some overlap in shape with Snowball (something rolling outwards); different element feel and effect.

### Fire — Dragon (ally)
A dragon flies out on a wandering, non-linear path from left to right, breathing fire down on individual enemies as it goes. Another ally like the Golem.
- Considered instead: a Dragon Slave style wave (Lina, Dota 2) — a line of dragon fire scorching everything in its path. Dropped: too close in shape to Snowball.

### Fire — Phoenix (built: fire L85)
A phoenix egg sits at the side of the field. As fire gets kills, little flames (souls) fly from the dead enemies to the egg. It grows, cracks and hatches; the phoenix swoops over the entire map damaging everything, then turns to ash and becomes an egg on the **opposite** side of the field, and the cycle repeats.
- Charged by kills rather than a timer: a visible build-up the player can watch.
- Strong capstone candidate.

## Not taken forward (this round)

Crit Bounce (it's just fire's Flame Chain again), Falcon (hawk from the treeline), Piercing Gale, Brittle, Rewind, Frozen Statues, Avalanche, Petrify, Aftershock, Landslide/overkill, Combustion, Scorched Earth, Overheat, a player-aimed (click) spell. Not rejected — just not picked; good spares for remaining gaps.

## Possible slotting

| Slot | Idea |
|---|---|
| Air 45 | Gust |
| Air 55 | open |
| Air 75 | Mirror Image |
| Air 85 | Wind Blade (capstone) |
| Ice 55 | Snowball |
| Ice 65 | Ice Wall |
| Ice 75, 85 | open |
| Earth 55 | Rolling Boulder |
| Earth 65 | open |
| Earth 85 | Golem |
| Fire 75 | Dragon |
| Fire 85 | Phoenix |

Leaves 4 open: air 55, ice 75 and 85, earth 65.

## Open questions

- Mirror Image: full or reduced damage for the copies?
- Wind Blade: overpowered capstone, or crit-gated?
- Ice Wall: how long should it hold, and does it block every lane or a section?
- Build order. Gust and Rolling Boulder are the smallest; Golem, Mirror Image, Dragon ally and Phoenix are the biggest (new kinds of entity).
