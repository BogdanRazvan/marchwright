# 0118. Act 3, the Frozen North, and one river through every act

**Date**: 2026-12-13
**Status**: Accepted

## Summary

A third act follows the Eastern Road: **The Frozen North**, 15 floors (run floors 31 to 45) against the
Northmen, the Orc Warbands and the Legion, with a new boss, **the Frost Jarl**. Act 2's map keeps its
countryside land (the user looked at sixteen other looks and kept this one). The map's river now runs
on from act to act: it leaves each act at the height where the next act's river comes in.

## Requirements

- **AC-1**: `contentDb.acts` holds three acts; act 3 (`src/content/acts/act3.ts`) has its own name, boss
  `frost_jarl` (pool `enemy`, Northmen) and three arenas.
- **AC-2**: Act 3's battle and elite pools are recruitable, unlocked Northmen, Orc and Legion units, costs
  1–2 for battles and up to 4 for elites; all three factions appear in ordinary fights.
- **AC-3**: Act 3's floors number after act 2's; a run marches on into it with the same warband, items,
  gold and health; a run in act 3 saves and loads; no act follows it.
- **AC-4**: Every act-3 scaling table has one entry per floor; budgets never fall between ordinary floors.
- **AC-5**: The river enters and leaves every act of a run at the same height, between the main lanes;
  that height differs between runs.
- **AC-6**: `npm run sim -- --runs 500`: act 3 is cleared by about as many of the runs that reach it as act 2.

## Design

- **River**: `sceneryInput` passes `mouth`, the y halfway between two rows of the main lanes
  (`riverGap(seed, …)` in `mapScenery.ts`, from the seed alone). `drawFresh` runs the river in the band that
  holds the mouth and pins every river point at x ≤ 0 or x ≥ w to it, through the smoothing. Without
  `mouth` (tests, previews) the river picks its band as before.
- **Boss**: the Frost Jarl (`characters/northmen/frost_jarl.ts`, sprite `art/sprites/units/frost_jarl.ts`):
  12,000 health, Winter Cleave (damage and frost around him), The Long Winter (more damage as he bleeds;
  under half health once, +40% armor and MR). Escort: Valkyrie, Warlord, First Spear, Runemaster.
- **Economy**: `rarityOdds` gets 15 more rows (one per run floor, checked by the content index).

## Assumption built on

- The act's name, factions, boss and arenas (Frost Hall, the Ember Pit, the Keep): picked without a brief.
- **No inns in act 3** (fixed floors 1 battle, 10 treasure, 14 rest): each inn sells a board slot and the
  board tops out at 13 after act 2's two inns.
- The campaign gets longer, so the whole-run win rate drops from 31.0% to 25.8%; act 3 is tuned to keep
  its clear rate near act 2's (83.2% vs 81.2% of the runs that reach it), not to hold 31%.

## Verify

`tests/acts.test.ts` (act 3 block), `tests/mapScenery.test.ts` ("the river from act to act"),
`tests/map.test.ts` (each act's own fixed floors).
