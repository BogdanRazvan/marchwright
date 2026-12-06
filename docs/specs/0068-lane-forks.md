# 0068. Lane forks: a choice every few floors

**Date**: 2026-12-06
**Status**: Accepted

## Summary

The user found that once on a lane there were no choices for 7 to 9 places. Measured over 300 act 1 maps
before this change: from a typical place the next choice was 3 floors away, 1 place in 10 was 9 or more
floors from one, and every map had a stretch of about 12 floors (up to 19) without a choice. The user
picked “a guarantee plus lane forks” over more crossings alone or forks without a guarantee.

## What changes (map generation, spec 0060's lane map)

- **Lane forks:** after the crossings and the side branches are laid out, each lane is walked floor by
  floor. Where its next choice (a crossing or a branch leaving it) is more than `maxGap` (3) floors ahead,
  a fork is added as late in that stretch as it fits: one place on a row beside the lane, reached from the
  lane's place on the floor before and rejoining the lane on the floor after. So the player picks between
  the lane's place and the fork's place for one floor.
- **Where a fork may sit:** on a floor a branch place may use (not floor 1, not the last two, not a fixed
  floor), on a cell no crossing or branch claims, and never on the same row as another fork one floor away
  (their roads would cross). When no cell fits, that stretch stays longer.
- **Kinds:** a fork's place is typed like a lane place of its lane (its theme's boost applies), with
  battles, elites and events weighted `forkFightBoost` (2) times more so fights stay the bulk of the map
  (spec 0060 AC-2: at least 55%). The fork rule then makes it a different kind from the lane's place on
  the same floor.
- **Data:** `maxGap` and `forkFightBoost` in `src/content/lanes.ts`; a fork's place carries `twin: true`.

## Not changed

- Side branches are still committed detours of 3 or 4 places; their places can be up to 4 floors from a
  choice.
- The last stretch before the boss (from 3 floors out) can still run without a choice: nothing can
  rejoin there.

## Acceptance

- At least 97% of lane places (outside the last 3 floors) have a choice within 3 floors; median 2 or less.
- Every fork's place has one road in from its lane's place the floor before and one road back to the
  same lane the floor after, and is not the same kind as the lane's place beside it.
- No two roads cross; every existing map test passes.
- `npm run sim` before and after is recorded in `docs/PLAN.md`.
