# 0163. Warlords

**Date**: 2026-12-25
**Status**: Built 2026-12-25; the choices marked _Assumed_ are open to change

## Summary

Who leads the run. You asked to "add the warlords" from the list of ideas: choose one of three leaders at the start, each bending a
rule, so every later decision in the run changes.

## Requirements

- **AC-1**: New run and Replay seed show three warlords, always the same three for a seed. The saved run is replaced only once one is
  picked; Back returns to the title. "March without a warlord" starts a normal run, no boon and no price (added 2026-12-26).
- **AC-2**: Each card says what the warlord gives (green) and costs (red), with every number read from the data at the run's trial.
- **AC-3**: The warlord's rules hold for the whole run, all acts, on top of the trial's.
- **AC-4**: The warlord shows in the run (boon and price on hover), on the summary and in the run history.
- **AC-5**: Fights you don't fight with your own warband (the Fighting Pit, wagers) are untouched, and so is every enemy.
- **AC-6**: A fight replays the same from its input. Old saves load and play on without a warlord.

## The eight

_Assumed_: all eight, their numbers, and three offered. A run can also start without one (2026-12-26, asked for by the user).

| Warlord           | Gives                                                                                | Costs                                                   |
| ----------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| The Quartermaster | start with a Common item, every won battle leaves one                                | won battles pay 1 gold less                             |
| The Widow         | when a unit or summon of yours falls, the rest gain 10% attack damage, up to 3 times | 2 recruits fewer to choose from                         |
| The Drillmaster   | 2 copies evolve a 1★ unit (higher stars need 3 as usual)                             | 1 board slot fewer, units 7% weaker                     |
| The Champion      | units have 22% more health and attack damage                                         | 1 board slot fewer                                      |
| The Moneylender   | 1 gold for every 5 held after each march fight, at most 3                            | a reroll costs 2 gold, not 1                            |
| The Relic Bearer  | start with a random Unique item                                                      | an item only every 3 won battles, which pay 1 gold less |
| The Surgeon       | each march fight won heals 2 health                                                  | elites pay 5 gold less                                  |
| The Herald        | each faction on your board counts 1 more unit                                        | units have 10% less health and attack damage            |

Every one should win about as often as a run without a warlord (the user's ask, 2026-12-26): `npm run warlords`, alone and with `--ease 20`.

## Decision

A warlord is a patch on the config, like a trial. `forRun(ctx, run)` (`src/core/warlord.ts`) lays it over the trial's, so rules, bot,
screens and texts read the same numbers. What no number can say stands beside the patch: `triggers` on your units in a fight, and a
`traits` rule for how factions count. `BattleInput.warlord` carries it into the simulation.

Changed from the pitch: "no gold but a free item every fight" became less gold, as a run without gold can't recruit, and "two factions
as if they were one" became the Herald, as most pairs of factions share no bonus to add up.

Rejected: a warlord as a unit on the board (it would need its own art, balance and slot), and a free pick of all eight (you would play one
favourite every run).

Tests: `tests/warlords.test.ts`. Balance: `docs/PLAN.md`.
