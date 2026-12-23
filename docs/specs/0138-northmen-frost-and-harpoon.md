# 0138. Northmen frost grows with stars, the Harpooner line at rare strength

**Date**: 2026-12-23
**Status**: Accepted (changes specs 0033 and 0039)

## Problem

- The Northmen's frost dealt the same damage at every star, while health about doubles. Teams with 4 Northmen won 82 / 61 /
  55% at 1★ / 2★ / 3★.
- Whaler and Sea Wolf Jarl are rare but were priced like commons (4 and 12). `power` compares units of the same cost,
  so it never showed that they were 11 to 13 points weaker than other rares.

## Decision

- **AC-1** Frost damage a second per stack, by the attacker's stars: 2 / 5 / 10 with 2 Northmen (was 2), 15 / 35 / 70 with 4
  (was 15), 20 / 45 / 90 with 6 (was 20). The slow is unchanged. The text shows all three.
- **AC-2** Whaler costs 6 and Sea Wolf Jarl 16.
- **AC-3** Harpoon costs 65 mana (was 80) and deals 120 / 390 / 720 (was 120 / 260 / 480), bleed 40 / 85 / 150 (was 30 / 55 / 90),
  the Jarl's splash 300 (was 200).
- **AC-4** Whaler 2050 health and 150 attack damage (was 1750 and 133), Jarl 4300 and 345 (was 3299 and 262).

## Left open

Knight, Priest, Bhikkhu Monk, Gokenin and Sekiwake, and their 3★ forms, are rare lines at common prices too.
