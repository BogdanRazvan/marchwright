# 0014. A second act

**Date**: 2026-11-29
**Status**: In Progress

## Summary

Beating the act 1 boss no longer ends the run: the warband marches on into act 2, The Eastern Road, a new
15 floor map with stronger enemies and a new boss, the Iron Shogun. Act 2's floors are numbered after act
1's (16 to 30), so everything that grows with the floor (team size, offer odds, recruit points) simply
carries on. Decided in an unattended (`--auto`) run, so every decision here is **Assumed**.

## Requirements

- **AC-1**: Winning the boss fight of any act but the last opens an "act cleared" screen; continuing from
  it starts the next act's map with the same warband, items, gold and lives. Winning the last act's boss
  wins the run.
- **AC-2**: Act 2 is data (`src/content/acts/act2.ts`), registered after act 1, with its own name, map,
  pools, events, boss and escort, budgets and stat scaling. Content validation covers it.
- **AC-3**: Map nodes carry run floors: act 2's run from 16 to 30 (`MapGraph.firstFloor`). Team size, offer
  odds, recruit points and lives lost per floor use the run floor; an act's own budget and stat tables use
  its local floor (1 to 15).
- **AC-4**: The top bar shows the current act's name; the map screen lays act 2's floors out like act 1's;
  floor labels read the run floor.
- **AC-5**: Old saves (act 1, no `firstFloor`) still load; a save taken in act 2 loads and plays on.
- **AC-6**: The bot plays both acts (`npm run sim`), and the report shows how many runs clear act 1 and how
  many win. Act 1's clear rate stays between 25% and 32%; at least 40% of the runs that clear act 1 also
  clear act 2.
- **AC-7**: Tests cover the act transition, the floor shift, the enemy budget lookup and an act 2 save.

## Decision

- **Transition**: a new phase, `actCleared { act }`, shown as its own screen; `leaveNode` continues. It
  rolls the next act's map from the run's `map` RNG stream and shifts its floors and node ids by the floors
  of the acts before it. Lives, gold, units and items carry over unchanged; no extra reward (Assumed).
- **Act 2, The Eastern Road** (Assumed theme): same map shape as act 1; the same enemy, elite and event
  pools (enemies evolve with their larger budgets); budgets from 24 to 50 and stats from +24% to +50%,
  tuned with the sim.
- **Boss, the Iron Shogun** (a new enemy character, Eastern Empire, 4★, 9000 health, 60 armor, 130
  attack): a heavily armoured lord with a great blade; blocks the first attack from each enemy, hits harder
  as he loses health, and casts a sweep that strikes everyone next to him and taunts them. Escort: Bhikkhu
  Monk, Gokenin, Adept Archmage, Titan Mech Mk II; no extra floor scaling on the boss (as in act 1).
- **Save version** stays 4: the new phase and the optional `firstFloor` add shapes without changing old
  ones, so no migration is needed.

## Build plan

1. Core: `MapGraph.firstFloor`, `shiftMap`, `actFloorOffset`, the `actCleared` phase and its `leaveNode`,
   local floor lookups in `generateEnemies`, save checks, satisfies **AC-1**, **AC-3**, **AC-5**.
2. Content: `act2.ts`, the Iron Shogun, registration, satisfies **AC-2**.
3. UI: the act cleared screen, map layout by `firstFloor`, satisfies **AC-4**.
4. Tools: bot handles `actCleared`; sim reports act 1 clears and wins over all floors, satisfies **AC-6**.
5. Tests, then tune act 2 with the sim and record it in `docs/PLAN.md`, satisfies **AC-6**, **AC-7**.

## Consequences

- A full run is twice as long; the bot's win rate now means "won both acts".
- The balance tools (`factions`, `comps`, `battle`) still measure against act 1's enemies.

## Follow-up

- [ ] Assumed: the theme, the boss, no reward between acts, act 2 reusing act 1's pools and map shape.
- [ ] Offer odds past floor 15 reuse floor 15's row; give act 2 its own rows if rarer units should grow
      likelier still.

## Build notes

- The first boss (11,000 health, a 3★ escort, +24% stats) stopped every run: 0% of the runs that reached it
  won. The tuned boss above lets 49% to 61% of the runs that clear act 1 win act 2.
- `npm run sim -- --runs 500`: act 1 cleared by 30.4%, the run won by 18.6% (61.2% of act 1 clears). Seeds
  2000 to 2399: 27.0% and 13.3% (49.1%).
- `activeFloor` now counts run floors on the map too, so the board keeps its size between acts.
