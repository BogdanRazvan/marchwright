# 0003. Random sticky target selection

**Date**: 2026-11-28
**Status**: Accepted

## Summary

Units pick a random enemy they can reach and stick with it until it dies, leaves their reach, or can't be
attacked. Melee units reach adjacent cells, ranged units reach their range. The pick uses the battle's seeded
random generator, so a battle still replays the same. Decided in an unattended (`--auto`) run; every decision
is marked **Assumed**.

## Context

`act()` in `src/core/battle/simulate.ts` keeps a unit's target while it is alive, not stealthed (`hidden`) and
within range; otherwise it takes `nearestEnemy(u)`, the first nearest in unit order. A taunt overrides the
target. Everyone always piles onto the same nearest enemy, and ties always break the same way.

## Requirements

- **AC-1**: When its target is missing, dead, out of reach or can't be attacked, a unit picks at random (battle
  RNG) among the enemies it can reach: within its attack range in cells (Chebyshev), so 1 cell (adjacent,
  diagonals included) for a plain melee unit and `range` for ranged; range modifiers count, as they do for
  attacking.
- **AC-2**: The unit keeps that target while it lives, stays in reach and can be attacked; it re-picks only then.
- **AC-3**: With no enemy in reach, the unit heads for the nearest enemy, as today, and picks at random once
  enemies come into reach.
- **AC-4**: "Can't be attacked" is one check (`canBeAttacked`): dead or stealthed today; any future state such
  as invulnerability goes there.
- **AC-5**: A taunt still forces the target.
- **AC-6**: Same battle input, same result; `src/core` stays pure. The random draw happens only when two or
  more enemies are in reach.
- **AC-7**: Tests (`tests/battle.test.ts`, `tests/targeting.test.ts`) cover sticking, re-picking on death,
  leaving reach and stealth, ranged reach, and seed variety; `npm run check` passes; the sim's win rate change is reported.

## Decision

Pick in a new `pickTarget(u)`: sort reachable enemies by uid, `rng.pick` among them (no draw for one), else
`nearestEnemy(u)`. **Assumed**: melee "near them" means in reach (adjacent, diagonals included); "leaves the
option" means leaves the attacker's reach; no invulnerability status is added (none exists); taunt keeps
overriding.

## Build plan

1. [x] `canBeAttacked`, `pickTarget` and the keep rule in `act()`; `nearestEnemy` uses `canBeAttacked`,
       satisfies **AC-1** to **AC-6**
2. [x] Tests in `tests/battle.test.ts`, satisfies **AC-7**
3. [x] Sim before and after, recorded in `docs/PLAN.md`, satisfies **AC-7**

## Consequences

- Damage spreads across a front line instead of focusing the nearest unit; balance shifts (measured).
- Every battle's events change once, by design; replays of a saved battle stay deterministic.
