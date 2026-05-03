---
date: 2026-05-02
topic: ability-design-matrix
---

# Ability Design Matrix

Every ability is a combination of these facets. To design a new ability, pick one option from each column. To find gaps, look for combinations we haven't used yet.

## The Facets

### 1. Origin (where does it come from?)

| Origin | Description |
|--------|-------------|
| Mage | Centered on or fired from the mage's position |
| Enemy | Centered on a targeted/hit enemy |
| Cursor | Centered on player click position |
| Map point | Fixed position on the map (e.g. a vertical line at x=400) |
| Roaming | Spawned entity that moves around the map (tornado, etc.) |
| Global | No origin — affects all enemies on map |

### 2. Shape (what area does it affect?)

| Shape | Description |
|-------|-------------|
| Single target | One enemy only |
| Line | Narrow path, hits everything along it |
| Cone | Fan shape, widens with distance |
| Circle | Radius around a point |
| Chain | Jumps from target to target |
| Rectangle/Wall | Wide line, like a barrier across the map |
| Global | Entire map |

### 3. Direction (which way is the shape oriented?)

| Direction | Description |
|-----------|-------------|
| Horizontal | Left-right across the map (perpendicular to enemy path) |
| Vertical | Up-down the map (along enemy path) |
| Diagonal | Angled, e.g. through a target toward enemies behind |
| Outward | Radiating from origin in all directions |
| Toward castle | Facing the direction enemies travel |
| Away from castle | Facing back toward enemy spawn |
| N/A | Shape has no orientation (circle, global, chain) |

### 4. Duration (instant or persistent?)

| Duration | Description |
|----------|-------------|
| Instant | One-time effect, immediate |
| Lingering | Effect persists for a few seconds at a location |
| Permanent | Always active while skill is owned |
| Moving | A spawned entity that travels and affects enemies it touches |

### 5. Big 5 Effect (what does it DO?)

1. Hit more enemies
2. Hit faster
3. Change hit-to-kill breakpoint
4. Buy more time (slow/freeze/knockback)
5. Big cooldown moment

---

## Current Skills Mapped

| Skill | Origin | Shape | Direction | Duration | Big 5 |
|-------|--------|-------|-----------|----------|-------|
| Chain (Fire L5) | Enemy | Chain | N/A | Instant | #1 Hit more |
| % Health Dmg (Fire L10) | Enemy | Single | N/A | Instant | #3 Breakpoint |
| Shatter (Fire+Ice L25) | Enemy | Circle | Outward | Instant + Lingering | #1 + #4 |
| Flame Burst (Fire L35) | Mage | Cone | Toward castle | Instant | #1 Hit more |
| Lightning Bolt (Fire L55) | Global | Single | N/A | Instant | #5 Big moment |
| Slow (Ice L5) | Enemy | Single | N/A | Lingering | #4 Buy time |
| Permafrost (Ice L10) | Enemy | Single | N/A | Lingering | #4 Buy time |
| Snow Bank (Ice L35) | Map point | Rectangle | Vertical | Lingering | #4 Buy time |
| Absolute Zero (Ice L55) | Global | Global | N/A | Instant | #5 Big moment |
| Splash (Earth L5) | Enemy | Circle | Outward | Instant | #1 Hit more |
| Smart Targeting (Earth L10) | Mage | Single | N/A | Permanent | #1 Hit more |
| Vortex (Earth+Air L25) | Enemy | Circle | Inward | Lingering | #1 Hit more |
| Fissure (Earth L35) | Mage | Line | Horizontal | Instant | #1 Hit more |
| Earthquake (Earth L55) | Global | Global | N/A | Instant | #1 + #4 + #5 |
| Burst (Air L5) | Mage | Single | N/A | Instant | #2 Hit faster |
| Crit (Air L10) | Enemy | Single | N/A | Instant | #3 Breakpoint |
| Dbl Atk Speed (Air L35) | Mage | Single* | N/A | Lingering | #2 Hit faster |
| Blizzard (Ice+Earth L45) | Map point | Circle | N/A | Lingering | #1 + #4 |
| Crit Bounce (Fire+Air L45) | Enemy | Chain | N/A | Instant | #1 + #3 |
| Tornado (Air L55) | Roaming | Circle | N/A | Moving | #1 + #5 Big moment |

*Dbl Atk Speed targets neighboring mages, not enemies

---

## Gap Analysis — Combinations We Haven't Used

### Unused Origins
- **Cursor** — no player-targeted abilities yet
- **Roaming** — no spawned moving entities (tornado, etc.)

### Unused Shapes
- **Diagonal line** — e.g. pierce through target to enemies behind
- **Cone from enemy** — blast behind the enemy hit

### Unused Combos Worth Exploring
| Origin | Shape | Direction | Could be... |
|--------|-------|-----------|-------------|
| Cursor | Circle | Outward | Player-targeted AoE nuke |
| Mage | Line | Vertical | Beam down the enemy path |
| Roaming | Circle | N/A | Tornado wandering the map |
| Enemy | Cone | Away from castle | Shockwave behind the killed enemy |
| Enemy | Line | Diagonal | Pierce shot through target |
| Mage | Rectangle | Horizontal | Wall of damage across the map |

### Duration Gaps
- No **moving** duration abilities yet (roaming tornado, rolling boulder, etc.)
- Most abilities are instant — more lingering zone effects could be interesting

---

## How To Use This

When designing a new ability:
1. Pick which Big 5 it serves
2. Check the matrix for origin/shape/direction combos we haven't used
3. Combine an unused combo with a Big 5 effect
4. Check it doesn't overlap with an existing skill's feel
