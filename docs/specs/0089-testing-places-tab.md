# 0089. Testing area: a Places tab to try every kind of place

**Date**: 2026-12-07
**Status**: Accepted

## Summary

You asked for a tab in the testing area where every type of place on the map can be tested easily.

## What it does

- The testing area has two tabs: **Fights** (the board, as before) and **Places**.
- Places lists every kind of place in the legend's order, each with its seal and the scout's line.
  Clicking one starts a practice run: the bot plays a run up to the first place of that kind it can
  reach, steering at each fork towards one, so the warband, gold and items suit that depth. Then the
  run walks straight into the place. If a toll blocks the way, it stops on the map with the place
  lit instead.
- A seed field gives the same run again; empty means a random seed. If no run from that seed (and the
  next 11) reaches the kind, the card says so.
- A practice run is never saved and never enters the run history. Your saved run is left as it was.
  Abandoning a practice run goes back to the title without touching the save.

## Assumed

- The run walks straight in rather than stopping on the map before the place.
- The bot steers to the first fork that still leads to the kind, not to the nearest one.

## Files

- `src/tools/practice.ts`: new. `runBefore` and `placeIsNext`.
- `src/ui/screens/PlacesTab.tsx`: new. The tab.
- `src/ui/screens/TestingArea.tsx`: the tab bar.
- `src/ui/store.ts`: `startPractice` and the `practice` flag (no save, no history).
- `src/ui/format.ts`: `LEGEND_ORDER` moved here from `MapScreen.tsx`.
- `src/ui/testing.css`: the tab's grid.
- `tests/practice.test.ts`: every kind is reachable; the same seed gives the same run.

## Game picker (2026-12-07)

The Game tile opens a "Which game?" row instead of marching straight in: Any game, or one of the 11 by name
(its rules as the tooltip). A named game marks every other game as played on the practice run
(`onlyGameLeft`, `src/tools/practice.ts`), so the game place rolls that one. `tests/practice.test.ts`
walks into the gauntlet and the brawl this way.

## Back to the tab (2026-12-07)

A practice run remembers the place it was started for (`practiceNode` in the store). Once you have been
in it and stand on the map again (no site, no evolution pending), the practice run ends and the testing
area opens on its Places tab (`testingTab`). A place left unentered (a toll you could not pay) does not
send you back.

## Side paths (2026-12-07)

- Under the places, a Side paths row has one card per kind of side path (spec 0060): a risky detour, a
  strange path, a quest and a quiet track. A click has the bot march to the fork where one leaves the
  road (`runToFork` in `src/tools/practice.ts`) and stops there, so you choose to take it and play it
  through to its end.
