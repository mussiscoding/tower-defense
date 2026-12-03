# Skills System

> Also read: [design-philosophy.md](design-philosophy.md)

**Covers:** `src/data/allSkills.ts`, `src/data/skillEffects/`, `src/utils/skillUtils.ts`, `src/utils/skills.ts`, `src/utils/gameLogic/globalSkills.ts`, `src/types/GameState.ts` (Skill, SkillContext types)

## Skill Definition

Skills are defined in `allSkills.ts` using the `Skill` interface from `GameState.ts`:

```typescript
interface Skill {
  id: string;
  name: string;
  description: string;
  cost: number;                              // Gold to purchase (one-time)
  unlockRequirements: SkillUnlockRequirement; // e.g., { fire: 5 }
  icon: string;
  category: "attack_modifier" | "active" | "spell";

  // Optional
  prerequisiteSkill?: string;     // Must buy this skill first
  priority?: number;              // Higher = cast first (active skills)
  cooldown?: number;              // Milliseconds
  global?: boolean;               // Fires on own cooldown, not tied to defenders
  cooldownUpgradeId?: string;     // Upgrade ID that reduces this cooldown

  // UI display
  statName?: string;
  statValue?: string | number | ((purchases) => string | number);

  // Event handlers (implement only what's needed)
  onAttack?: (defender, target, context) => void;
  onHit?: (enemy, damage, context) => void;
  onEnemyDeath?: (enemy, context) => void;
  onGlobalCast?: (context) => void;
  onIdle?: (defender, context) => void;
  canCast?: (defender, context) => boolean;
}
```

## Skill Categories

| Category | Cooldown | Trigger | Examples |
|----------|----------|---------|----------|
| `attack_modifier` | None (passive) | Every arrow hit | Fire chain, ice slow, earth splash, air crit |
| `active` | Per-defender (`defender.skillCooldowns`) | On defender attack/idle | Air burst, earth fissure, earth land mines, fire fatal bonds |
| `spell` | Global (`TrackingState.globalSkillCooldowns`) | Own cooldown timer | Earthquake, blizzard, firestorm, lightning bolt, ring of fire, gust, rolling boulder, snowball, ice wall, mirror image, golem, dragon, echo, updraft, ice lens |

## Event Handlers

### `onAttack(defender, target, context)`
- **Called in:** `updateDefenders()` in `defender.ts`
- **When:** Defender fires an attack
- **Use:** Create extra arrows, fire special projectiles, track attack counts

### `onHit(enemy, damage, context)`
- **Called in:** `processArrowImpacts()` in `arrow.ts`
- **When:** Arrow reaches target
- **Use:** Bounce arrows, apply slow/freeze, splash damage, crit checks
- **Context extras:** `sourceArrowBounceCount`, `sourceDefenderId`

### `onEnemyDeath(enemy, context)`
- **Called in:** `processArrowImpacts()` in `arrow.ts` AND `GameArea.tsx` (for splash/zone kills)
- **When:** Enemy health reaches 0
- **Use:** Shatter (freeze nearby), chain reactions

### `onGlobalCast(context)`
- **Called in:** `processGlobalSkills()` in `globalSkills.ts`
- **When:** Global cooldown expires
- **Use:** Map-wide effects (earthquake, tornado, blizzard, etc.)
- **Requires:** `global: true` flag on the skill

### `onIdle(defender, context)`
- **Called in:** `updateDefenders()` in `defender.ts`
- **When:** Defender has no enemies in range AND cooldown ready
- **Use:** Land mine placement

### `canCast(defender, context)`
- **Called in:** `getBestActiveSkill()` in `skillUtils.ts`
- **When:** Checking if active skill should fire
- **Returns:** `true` to allow, `false` to skip
- **Use:** Fissure (only after N attacks)

## SkillContext

Passed to all handlers. Contains everything a skill might need to affect the game:

```typescript
interface SkillContext {
  purchases: Record<string, number>;
  enemies: Enemy[];
  arrows: Arrow[];              // Push new arrows here
  elements: Record<ElementType, ElementData>;
  skillVisuals: SkillVisual[];
  vortexes: VortexData[];
  tornados: TornadoData[];
  snowBanks: SnowBankData[];
  aoeZones: AoeZoneData[];
  landMines: LandMineData[];
  bonusDamage: BonusDamage[];
  predictedArrowDamage: Map<string, number>;
  damageNumbers: DamageNumber[];
  coneEffects: ConeEffect[];
  lightningBolts: LightningBoltData[];
  achievementEvents?: { criticalHitCount: number; splashHitCounts?: number[] };
  sourceArrowBounceCount?: number;
  sourceDefenderId?: string;
  defenders?: Defender[];
  attackSpeedBuff?: AttackSpeedBuff;
}
```

## Where area skills land

Ring of Fire, Blizzard, Firestorm, Updraft and Tornado pick their spot with `pickWeightedCluster(enemies, radius)` (`targeting.ts`): a random enemy, weighted by the square of how many enemies are within the skill's radius of it. Big clusters are much likelier than stragglers but not certain, so skills cast close together tend to spread out rather than all piling onto the biggest cluster. Snowball (a band), Rockfall with Smart Targeting (the densest spot is that upgrade's point), Lightning Bolt (highest HP) and Snow Bank (a full-height wall) keep their own rules.

## AoE zones as damage pulses

Ground effects deal damage through `AoeZoneData` (`aoeZone.ts`), which damages every enemy inside `radius` each 50ms tick for `duration`. Two optional fields turn a zone into a pulse: `innerRadius` hits only the band between it and `radius`, and `once` hits each enemy at most once (used by Ring of Fire's rings). Zone damage numbers and XP are batched every 250ms, and a zone's leftover batch is flushed when it expires, so short pulses still grant XP.

## Sweeps: a front crossing the field

Skills where something travels across the field and hits each enemy as it arrives (Gust, Rolling Boulder, Snowball, Phoenix) push a `SweepData` to `context.sweeps`; `sweep.ts` processes them all. A sweep has a damage, an optional `lane` (a horizontal band, which can drift and grow towards `endY`/`endRadius` as it crosses; none = the whole field) and optional effects (`pushDistance` knockback, `stunMs` stun, `slow`, `carry`). A `lane` only works on horizontal sweeps (it's a horizontal band). `direction` sets which way it travels: `"right"` (the default, from the castle wall, like every mage skill), `"left"`, or `"down"`/`"up"` across the whole field vertically (Phoenix), where it hits enemies as a horizontal line passes them. Its renderer should place the front with `sweepFront` (`sweepFront.ts`), the same function the logic uses, so the visual and the hits stay in step. For a new sweeping skill, add an effect field here rather than a new entity type.

## Snowball carry

Snowball (ice L85, the capstone) is a sweep with `carry` instead of damage. Each enemy it reaches gets `Enemy.carried` (the sweep, a random angle, the ball's current radius, and the burst damage and stun). From then on `processSweeps` holds it at the ball's centre each tick and `moveEnemies` leaves it alone. Guardians and bosses get picked up too, but maddened and airborne enemies don't. When the sweep is over, its enemies tumble out around where the ball stopped (kept on the field, since the ball ends half off the edge), each taking `ICE_SNOWBALL_BURST_MULT` × ice damage and a stun. The burst is ~10% of an enemy on purpose: the reward is the carry back to the forest, not the kill. Any carried enemy whose sweep is gone is released the same way, which also covers a save loaded mid-roll (enemies are saved; sweeps aren't).

## Mirror Image copies

Mirror Image adds temporary air mages to `entities.defenders`, marked with `Defender.mirror` (`until`, `fromY`). They're full mages: per-mage skills (Flurry, Madness charges, per-mage actives) work on them unchanged, while global spells still fire once. GameArea removes them at `until`; `saveGame` never saves them (the loader would treat them as duplicate mages and refund their hire cost). Code that looks up "the" mage of an element should find the original, which is always first in the list.

## Phoenix

A passive with no cooldown: `processPhoenix` (`phoenix.ts`, called after arrow kills in GameArea) keeps `entities.phoenix` (one egg, not saved: it restarts empty on load). Every kill sends a soul to the egg, whatever made it (GameArea gathers each tick's arrow kills plus anything else that reached 0 HP, just before dead enemies are removed), but only while there's an egg: kills from the hatch until the new egg has formed (including the phoenix's own swoop) are lost, on purpose, so it never feeds itself. Castle death clears it like the other skill entities. Kills don't record which element made them, so "fire kills only" would need enemies tagging with their last hit. At `soulsNeeded` it hatches and pushes a full-field sweep starting after the hatch; when the flight ends the egg is reborn on the opposite side. The egg sits at the top or bottom middle of the field and the phoenix dives down or up it: deliberately unlike the mage skills, which all sweep left to right. Its timings (`FIRE_PHOENIX_*_MS`) are skill data, read by both the logic and the renderer.

## Echo

Echo (earth L65) opens a window (`entities.echo`: `from`, `until`, and a `queue` of casts to repeat). While it's open, every global spell (`processGlobalSkills`) and every mage's active skill (`updateDefenders`) that's cast is queued to happen again `EARTH_ECHO_DELAY_MS` later; the repeat re-aims at that moment (spells run their own targeting via `castGlobalSkill`, actives target their mage's nearest enemy), doesn't touch cooldowns, and marks its skill visuals `echo` so they're drawn stone-tinted. Not echoed (`NOT_ECHOED`): Echo itself and Mirror Image. Its cooldown is 67s on purpose: it shares no multiples with the round cooldowns, so the window drifts against them and every skill gets echoed some of the time (a skill on a cooldown that divides Echo's would be phase-locked: echoed every time or never).

## Frozen Dead

A passive with no cooldown (ice L55, like Phoenix). When GameArea gathers each tick's kills (the same list Phoenix uses), `raiseFrozenDead` (`frozenDead.ts`) turns enemies that died frozen or slowed into thralls in `entities.frozenDead` (`ThrallData`, not saved), up to `ICE_FROZEN_DEAD_MAX` (5, +1 per upgrade). A thrall keeps the enemy's sprite and its punches are sized from that enemy's max HP: `ICE_FROZEN_DEAD_DPS` (12%) of it per second, landing every `ICE_FROZEN_DEAD_PUNCH_MS`. So thralls keep up with the waves without any ice-damage scaling, and a guardian's thrall hits like a guardian. `processFrozenDead` (after the golems) walks each one at the nearest enemy in a 30° cone ahead of it, on a slight angle so they meet (any wider and it can chase an enemy walking away at its own speed forever); with nothing in the cone it walks on and waits 180px short of the forest for the next wave. Once an enemy is within reach in its lane, it stops. Then it holds that enemy face to face (pushing its x back each tick, after `moveEnemies`) and punches it until it dies, and then walks on. Thralls last `ICE_FROZEN_DEAD_LIFE_MS` (10s) flat, whatever happens to them: enemies have no attacks, so nothing wears them down. Carried and airborne enemies are ignored. A thrall's kill can raise another thrall if that enemy was slowed.

## Ice Lens

Ice Lens (ice L75) raises a lens for `ICE_LENS_WINDOW` (`entities.iceLens`: `from`, `until`, and `flashes`, the split points for the glint). It stands at `ICE_LENS_X`, a little in front of the castle wall. `processIceLens` (`iceLens.ts`) runs on each tick's arrows just before `processArrowImpacts`: an arrow that has crossed the lens since it was fired keeps flying to its own target, and `ICE_LENS_SHARDS - 1` extra shards (2 in total, 3 with the upgrade) leave from the crossing point. Each shard is a full copy, with the same damage, on-hit skills and special projectile, so it's a real hit: it triples the on-hit procs, not just the arrow damage. Each shard aims at a different enemy, the one with the least already flying at it (nearest the castle on a tie), so the shards spread along the front. Their damage is added to `predictedArrowDamage`. Arrows and shards are marked `lensed` so they split once only. Only arrows fired from behind the lens cross it, so that's the mages and their Mirror Image copies: bounces and Corpse Bloom thorns start out in the field and don't split.

## Renamed skills

When a skill is replaced in its slot, add `old_id: "new_id"` to `RENAMED_SKILLS` in `saveSystem.ts` so saves that bought the old one own the new one (fire L10 Percentage Health Damage → Ring of Fire).

## Cooldown Mechanics

### Global skills
- Stored in `TrackingState.globalSkillCooldowns` as `{ skillId: readyAtTimestamp }`
- Processed every tick in `processGlobalSkills()`
- Cooldown set: `currentTime + calculateActualCooldown(skillId, purchases)`

### Per-defender active skills
- Stored in `Defender.skillCooldowns` as `{ skillId: readyAtTimestamp }`
- Checked by `isSkillOffCooldown()` in `skillUtils.ts`
- Set by `setSkillCooldown()` in `skillUtils.ts`
- `getBestActiveSkill()` selects highest-priority skill that's off cooldown and passes `canCast`

### Cooldown value calculation (`skills.ts`)
```typescript
calculateCooldownValue(baseValue, cooldownUpgradeId, purchases, minNumber?)
// = baseValue - (upgradeCount * upgradeAmount), floored at minNumber
```

## Skill Values (`skills.ts`)

Base values live in `SKILL_BASE_VALUES` in `allSkills.ts`. Computed at runtime:

```typescript
calculateSkillValue(baseValue, upgradeId, purchases, maxValue?)
// = baseValue + (upgradeCount * upgradeAmount), capped at maxValue
```

## Purchasing & Unlocking (`skillUtils.ts`)

**Skill states:** `"locked"` | `"purchaseable"` | `"insufficient_gold"` | `"purchased"`

**Unlock requires:**
1. Element level meets `unlockRequirements` (e.g., `{ fire: 5 }`)
2. `prerequisiteSkill` purchased (if set)
3. Sufficient gold

**Key functions:**
- `getSkillState(skill, elements, gold, purchases)` - Check current state
- `getSkillsForElement(elementType)` - All skills for an element
- `getPurchasedSkillsForElement(elementType, purchases)` - Purchased only
- `purchaseSkillSliced()` - Deducts gold, sets `purchases[skillId] = 1`

## How to Add a New Skill

1. **Define base values** in `SKILL_BASE_VALUES` in `allSkills.ts`
2. **Create effect handler** in `src/data/skillEffects/yourSkillHandler.ts`
3. **Add skill definition** to the `allSkills` array in `allSkills.ts` with:
   - Correct `category`, `unlockRequirements`, `cost`
   - Reference your handler(s) in the appropriate event fields
   - Set `global: true` + `cooldown` if it's a global spell
   - Set `priority` if it's an active skill competing with others
4. **Add upgrade** (if needed) in `upgrades.ts` with matching `prerequisiteSkill`
5. **Audit every damage path for XP** — if the skill deals damage in a new way (zone, direct mutation, delayed), every code path where that damage is applied must also grant XP via `grantElementXP()` or the damage flush system. Check: arrow hits, splash kills, zone ticks, detonations, on-death effects. This is the most commonly missed step.
6. **Test the visual feedback** — can the player see and feel the skill firing? Put every timing the logic needs (wind-up to damage, gaps, travel, visual length) in `SKILL_BASE_VALUES` and have the renderer read it; never import from a renderer (see "Timings" in visual-effects.md).
7. **Draw an icon** — add an 11x11 pixel map for the skill id to `.claude/skills/td-sprite/scripts/skill_icons.py` and run it. `SkillsRow.tsx` picks up `src/assets/skill-icons/<skill id>.svg` automatically; without one, the tile shows `icon` (the slot number).

## Don't Do This

- **Don't mutate `elements` directly in skill handlers** — use `grantElementXP()` from mutations.ts for XP
- **Don't forget `predictedArrowDamage`** when creating new arrows in handlers — update the map or targeting breaks
- **Don't add a global skill without `global: true`** — it won't be processed by `processGlobalSkills()`
- **Don't assume handler order** — `onHit` handlers from multiple skills all fire, order isn't guaranteed
- **Don't create damage without visual feedback** — always add to `damageNumbers` or `skillVisuals`
- **Don't use seconds** — all time values in the codebase are in **milliseconds**. Cooldowns, durations, timestamps — everything. If you define a cooldown as `60` instead of `60000`, it will fire every frame. If something looks like it's in seconds, it's a bug.
- **Don't create a new damage path without XP** — damage happens in multiple places (arrow impact, splash, zone ticks, detonations, on-death effects, madness). Every place that deals damage must also grant XP. If you add a skill that deals damage in a new code path, trace every branch where `damageEnemy()` or health mutation happens and ensure `grantElementXP()` or damage flush accumulation is there too.
