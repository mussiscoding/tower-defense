# Air Upgrades Brainstorm

## Upgrade Design Philosophy

- Upgrades should be impactful (~2x power jump), not small incremental stats
- Only add an upgrade where it feels good — not every skill needs one
- Mage star purchases already fill the "drip feed" purchasing role
- Every upgrade should serve one of the Big 5
- Always unlock at a star boundary (6, 11, 16, 21, 26, 31...) but pricing may be anywhere in that star bracket (e.g. an upgrade unlocked at 11★ may cost anywhere between the cost of 11★–16★ mages)

---

### Burst (L5)
- **Upgrade**: Increased shots per burst (5 tiers)
  - Base: 2
  - Upgrade 1: 3
  - Upgrade 2: 4
  - Upgrade 3: 6
  - Upgrade 4: 8
  - Upgrade 5: 10
- Already wired via `air_burst_shots_upgrade`
- Big 5: #1 Hit more enemies

### Critical Hit (L10)
- **Base change**: Crit multiplier reduced from 2x to 1.5x
- **Upgrade**: Increasing crit damage per purchase (6 tiers)
  - Base: 1.5x
  - Upgrade 1: 2x
  - Upgrade 2: 2.5x
  - Upgrade 3: 3x
  - Upgrade 4: 4x
  - Upgrade 5: 5x
- Already wired via `air_critical_hit_damage_upgrade`
- Big 5: #3 Breakpoint

### Double Attack Speed (L15)
- **Upgrade A**: Increase multiplier from 2x to 4x (1 purchase)
- **Upgrade B**: Increased duration (2 tiers)
  - Base: 6s
  - Upgrade 1: 8s
  - Upgrade 2: 10s
- Big 5: #2 Hit faster

### Vortex (L25)
- **Upgrade A**: Double pull radius (1 purchase)
- **Upgrade B**: Double pull strength (1 purchase)
- Already wired via `vortex_pull_radius_upgrade`
- Big 5: #1 Hit more enemies (grouping for splash/AOE)

### Tornado (L35)
- **Upgrade**: Reduced cooldown
- Already wired via `air_tornado_cooldown_upgrade`
- Scaling: 90s → 80s → 70s → 60s (3 tiers)
- Big 5: #5 Big cooldown moments
