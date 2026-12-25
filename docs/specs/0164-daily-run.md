# 0164. Daily run

**Date**: 2026-12-25
**Status**: Built 2026-12-25; the choices marked _Assumed_ are open to change

## Summary

You asked for a daily run, from the list of ideas: everyone gets the same seed and warlord, with one score to beat.

## Requirements

- **AC-1**: The title has a Daily run. Its panel names the day's warlord with boon and price, your best score today and those of earlier days.
- **AC-2**: The day alone decides the seed and the warlord. The same choices give the same run, fights included.
- **AC-3**: It never touches your own saved run; both can be under way at once.
- **AC-4**: A try ends with a score: 10 a floor, 5 a battle won, and for a won run 200 and 2 for each health left. A try given up from the
  menu counts for what it reached.
- **AC-5**: The summary shows the score, how it adds up and your best of the day, and copies the result as text.
- **AC-6**: A daily left unfinished at midnight can be finished, and counts for its own day.
- **AC-7**: The run's status line and the run history say which day's daily it was.

_Assumed_: the points, as many tries as you like with the best one counting, always Trial 0 (so it is open to everyone), the day by the
player's own clock, and that a daily won opens the next trial like any other win.

## Decision

`RunState.daily` holds the day. `newDailyRun` (`src/core/daily.ts`) makes the run from it. Other runs get fresh dice for each fight (spec 0034);
a daily keeps the seed the run derives, or two players with the same team would see different fights. The save goes to its own slot,
and scores to another (`src/ui/dailyScores.ts`), the last 30 days.

Rejected for now: an online table. The game has no server, and scores sent from a browser are easy to fake. Two players compare by
sending the copied result. Players on different versions of the game may get different runs.

Tests: `tests/daily.test.ts`.
