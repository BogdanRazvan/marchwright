# 0073. Damage board: a right rail, damage by type, either team

**Date**: 2026-12-06
**Status**: Accepted

## Summary

You picked option G ("Right rail") from the design suggestions round for the damage board, and asked for a
way to hide it and to see the enemy's damage too. The board from spec 0015 becomes a slim rail under the
enemy synergies. Each unit shows one damage number (attack and ability together) and a bar stacked by damage
type. Crits and the attack and ability columns are gone from the view.

## What it does

- **Place.** It hangs under the enemy synergy chips, in the same column (`.battle-synergies.enemy`), so it
  never covers a chip on either side and the list scrolls inside the room left.
- **One line per unit.** Name with its faction dot, damage dealt, a bar stacked physical, magic and true,
  and under it the damage it took and the health it restored (only when not zero).
- **Damage types.** Physical is steel, magic violet with stripes, true gold with dots: the same hues as the
  floating battle numbers, with a texture each so the split reads without colour. A legend sits on top.
  The bar has a spoken label ("Deadeye: physical 3718, magic 708").
- **Yours or the enemy's.** A two way switch picks the side; the header shows that side's total.
- **Summons fold.** Two or more summons fold into one "Summons ×N" line; a link shows or folds them.
- **Hide.** × on the board, the D key or the Damage button in the controls bar hide and show it, as
  before; the setting `showDamageReport` still sets the default.
- **Live and final.** It refreshes every 5 ticks while the fight plays; the title reads "Battle report"
  once it ends.

## Data

`battleMeter` (`src/core/battle/meter.ts`) adds `byType: Record<DamageType, number>` per row: the dealt
damage (attack plus ability, overtime left out) by the damage event's `damageType`. `attack`, `ability` and
`crits` stay for `src/tools/history.ts` and the tests. `tests/meter.test.ts` checks the split against the
events for both teams.

## Assumed

- The side switch starts on your warband each battle (not remembered).
- All of a side's summons fold into one line, whatever their kind.
