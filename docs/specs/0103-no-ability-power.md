# 0103. No ability power

**Date**: 2026-12-08
**Status**: Accepted

## Summary

You asked to remove ability power. It was unclear what it improved: it raised a heal or a nuke, but it
did nothing for a summon or a buff. Skills now get better in ways that work for every kind of skill:
they come round sooner (mana) or fire twice (double cast).

## Requirements

- **AC-1**: The `abilityPower` stat, the `ap` flag on amounts, and the ability power line in stats and
  tooltips are gone. A skill's numbers are its own: the tooltip shows what it does.
- **AC-2 Replacements**:

  | Source | Before | After |
  |---|---|---|
  | Focus Shard | +15 ability power | +15% mana gain |
  | Archmage's Orb | +40 more ability power (+70 total) | +20% more mana gain (+50% total) |
  | Mystic 2 | +35 ability power for all your units | all your units: 60% chance to cast twice (40% at first; raised by the Mystic 2 buff) |
  | Mystic 4 | +45 for all; Mystics +20 starting mana | all: 60% double cast; Mystics +30% more and +20 starting mana |
  | Dao Initiate's blessing | +30% damage, +30 ability power | +30% damage, +30% mana gain |

- **AC-3**: The healing guard (`tests/healing.test.ts`, spec 0010) still holds.
  - Any Mystic mana gain of 10% or more put that scenario's healers over the 65% cap, so the Mystic trait
    uses double cast instead.
- **AC-4**: `sim`, `factions` and `power` are run before and after and logged in `docs/PLAN.md`.
- **AC-5 Testing area**: items drag from its item lists and its item bench onto units on its board.
  - An item fuses with a held item when the two make something, else it takes a free slot.
  - Off the item bench, the item leaves the bench.
  - A list stays draggable when it is full.
