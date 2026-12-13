# 0043. Run history

**Date**: 2026-12-01
**Status**: Accepted (built 2026-12-01)

## Summary

The game keeps a history of your last 12 runs in this browser: every fight with its full input (both
lineups and items, the dice, the ground), its result and pay, and your whole warband going in; how the
run ended and the final warband. A Run history screen (title and Esc menu) lists them, and exports a run
as a file. `npm run history -- <file>` replays each fight and explains it: who dealt and took the damage,
who fell first, the enemy's top dealer.

## Requirements

- **AC-1**: `src/ui/history.ts` (browser storage, UI layer): a record starts with a new run; each finished
  fight is added; the run's end (victory, defeat, or abandoned from the menu) closes it. A run already in
  progress when this shipped is recorded from then on, marked partial. The last 12 runs are kept.
- **AC-2**: Run history screen: runs newest first (outcome, date, floor reached, fights won and lost,
  seed); open one to see its fights (floor, node, won or lost, both lineups); Export this run; Clear
  history.
- **AC-3**: `npm run history -- <file> [--all]`: each fight replayed with today's content; losses (all
  with `--all`) show both sides' damage reports; a fight that replays differently is flagged (content
  changed since).
- **AC-4**: A test plays a bot run with recording on; `npm run check` passes.

## Build plan

1. [x] The record and the store hooks. AC-1.
2. [x] The screen and export. AC-2.
3. [x] The report tool and the test. AC-3, AC-4.
