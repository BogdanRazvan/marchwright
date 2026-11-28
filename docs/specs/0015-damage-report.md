# 0015. Damage report in battle

**Date**: 2026-11-29
**Status**: Accepted

## Summary

During a battle and after it ends, a panel on the battle screen shows, for each of your units, the attack
damage it dealt, its ability damage, the damage it took and the healing it did. The numbers come straight
from the battle's event log, so they always match what happened on the field.

## Requirements

- **AC-1**: A pure function `battleMeter(events, team, db, untilTick)` (`src/core/battle/meter.ts`) returns one
  row per unit of the team: attack damage, ability damage, damage taken, healing done, and whether it is a
  summon, counting only events up to `untilTick`.
- **AC-2**: Attack damage is what its basic attacks dealt (extra hits included). Ability damage is everything
  else it dealt: abilities, damage over time, passive and item procs, blocked blows sent back. Damage counts
  what reached health or shields. Healing is the health its heals restored (healers' basic attacks
  included). Damage taken counts every source, overtime included.
- **AC-3**: The battle screen shows the panel for your side while the battle plays (updated a few times a
  second of battle time), and with the final numbers once it ends, until you continue. Rows are sorted by
  damage dealt; summons are marked. `D` or the panel's button hides and shows it.
- **AC-4**: Tests cover the categories, the cut at a tick, and summons; `npm run check` passes.

## Decision

Rows for your team only, as asked. Summons get their own rows (a turret or the Jonin's Genin), not folded
into their caller, since the event log doesn't record who summoned whom. Shields given are not counted
(not asked for).

## Build plan

1. `src/core/battle/meter.ts` and its export, satisfies **AC-1**, **AC-2**.
2. `DamageMeter` component and the battle screen wiring, satisfies **AC-3**.
3. `tests/meter.test.ts`, satisfies **AC-4**.
