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

### Ice — Snowball (built: ice L55; reworked into the L85 carry capstone in round 3)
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

### Fire — Dragon (built: fire L75, side-on, one pass)
A dragon flies out on a wandering, non-linear path from left to right, breathing fire down on individual enemies as it goes. Another ally like the Golem.
- Considered instead: a Dragon Slave style wave (Lina, Dota 2) — a line of dragon fire scorching everything in its path. Dropped: too close in shape to Snowball.

### Fire — Phoenix (built: fire L85)
A phoenix egg sits at the side of the field. As fire gets kills, little flames (souls) fly from the dead enemies to the egg. It grows, cracks and hatches; the phoenix swoops over the entire map damaging everything, then turns to ash and becomes an egg on the **opposite** side of the field, and the cycle repeats.
- Charged by kills rather than a timer: a visible build-up the player can watch.
- Strong capstone candidate.

## Round 2 (2026-11-28): the last four slots

Built since round 1: everything above except the Dragon. Open: air 55, ice 75, ice 85, earth 65.

### Air 55 — Updraft (built: air L55)
A whirl lifts a cluster of enemies into the air (shadows left on the ground, legs kicking), holds them there helpless, then drops them to slam down for damage. Picked for the look: nothing else in the game lifts enemies, and it reads nothing like a freeze.

### Considered, not picked (and why)
- **Brittle** (frozen enemies take double damage from every mage): enemies aren't frozen for long, and only by the ice mage's own hits, so it may not do much. Better idea: merge with **Cold Snap** so every frozen enemy is brittle, which pairs well with Absolute Zero; could simply be an Absolute Zero upgrade rather than its own skill.
- **Glacial Prison** (encase the toughest enemy, store the damage it takes, release it as a shatter): there's rarely a scary toughest enemy (guardians are rare; otherwise it's ~10% stronger than its neighbour), and if it's at the back nothing hits it, so nothing is stored.
- **Aftershock** (Earthquake/Rockfall leave damaging cracked ground): reasonable, still in the running for earth 65.
- **Quicksand** (enemies sink and take damage in a pit): cool, but risks being "another circle where enemies take damage".
- **Jet Stream** (projectiles through a band of wind hit harder): interesting, but air already empowers the team (Attack Speed Buff).
- Falcon, Rewind, Petrify (just freeze), Piercing Gale (just fire's chain), Avalanche (too close to what's built): out.

### Idea to explore: every element empowers the team
Air already does (Attack Speed Buff), and the bar it sets is that you *see* it: every mage visibly firing about twice as many projectiles. A team boost should change what the other mages visibly do, not a hidden number. Rejected: "enemies take more damage" debuffs (fire alight / ice brittle / earth cracked are the same thing three times, and invisible), and "give every mage this element's effect for a while" (earth splash, ice slow: lame).

Starting points that pass the bar:
- **Fire — Overdrive:** every mage's skill cooldowns reset at once, so all their skills go off together. Bigger the more skills you own.
- **Earth — Echo** (built: earth L65, 10s window every 67s): for a while, every skill any mage casts happens twice, the repeat a beat later and ghostly stone-tinted.
- **Ice — Ice Lens** (built: ice L75, 2 shards, 3 with the upgrade, each aimed at a different enemy): a crystal lens in front of the wall splits every arrow that flies through it into three shards. Visible, but "more arrows" again, close to air in spirit.

John likes all three; **Echo** most. Ice Lens: arrows themselves are only ~4% of damage late game (balance-baselines checkpoint 2), but if each shard is a real hit it triples the on-hit skill procs (chain, Flame Burst, Rubble, crits → Madness and Wind Blade, Permafrost), which is where the damage is.

## Round 3 (2026-12-02): an ice capstone, and ice 55

Ice Lens went in at 75 (interesting, but not a capstone). Considered for 85: Frozen Dead, Stasis (time stops, every projectile hangs in the air, all lands at once doubled; too close to Absolute Zero), Glacier (a slow ice front grinding out from the castle; Ice Wall plus a sweep), Comet (too close to Rockfall).

### Ice 85 — Snowball, reworked to carry (built)
Snowball moves up from 55 and becomes the capstone: it rolls slower (4.5s across), and instead of hitting what it passes it **picks enemies up**, a whole wave bundled into the ball with their little legs poking out and kicking, and carries them back to the forest edge. There it bursts: they tumble out, take a hit (20x ice damage, ~10% of an enemy, so it's a carry, not a kill) and lie stunned for 2s. Guardians and bosses get rolled up too, because it's funny. 45s cooldown, finishes at 90px radius (+10 per Size upgrade).

### Ice 55 — Frozen Dead (built)
Enemies that die while frozen rise as ice versions of themselves, turn round and march back towards the forest, fighting the enemies they meet like the Golem does: punching, and taking a while to go down. Different from Madness, which is immediate (a maddened enemy charges and explodes); thralls stick around. Ties the ice freezes (Permafrost, Absolute Zero, Snow Bank) to a payoff. Settled: enemies that die frozen **or slowed** rise; up to 5 at once (+1 per upgrade, to 8); each holds the first enemy it meets and punches for 20% of its own max HP (as an enemy) per second; a flat 10s life, nothing wears them down.

## Not taken forward (this round)

Crit Bounce (it's just fire's Flame Chain again), Falcon (hawk from the treeline), Piercing Gale, Brittle, Rewind, Frozen Statues, Avalanche, Petrify, Aftershock, Landslide/overkill, Combustion, Scorched Earth, Overheat, a player-aimed (click) spell. Not rejected — just not picked; good spares for remaining gaps.

## Possible slotting

| Slot | Idea |
|---|---|
| Air 45 | Gust |
| Air 55 | Updraft |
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
