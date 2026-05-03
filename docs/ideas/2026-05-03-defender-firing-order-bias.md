# Defender Firing Order Bias

Defenders fire in array order every tick (`defenders.map()` in `updateDefenders`). The first defender in the array always gets first pick of targets via `predictedArrowDamage`.

In degenerate cases (one enemy per wave, same element/speed), the same mage would consistently get kills and level faster.

Not a real problem in practice — different attack speeds, multiple enemies, and tick timing provide natural variation. But worth knowing about if XP imbalances are ever observed.

Potential fix: shuffle defender processing order each tick.
