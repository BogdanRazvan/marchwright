# 0108. Board buffs last five fights

**Date**: 2026-12-09
**Status**: Done

## Summary

Board-wide buffs (the shrine detour, the drill sergeant's and the herbalist's board stats, the rest
site's Drill) used to go into each board unit's own bonus for good. They were too strong. Now each is a
blessing on the run: every unit on the board fights with its stats for the next `run.blessingFights`
fights (5), then it wears off.

## Decisions (yours, 2026-12-09)

- "All of these types of bonuses are too strong, so limit them for the next 5 fights."
- Assumed: a blessing follows the board, not the units that were on it when it was given; a unit moved to
  the bench fights without it, one moved onto the board fights with it.
- Assumed: every fight counts down (march battles, place fights, each siege fight); minigame fights
  neither use nor wear it.
- Decided 2026-12-10 ("remember all stats increase are temporary (next 5 fights)"): every stat gain is
  timed, single-unit ones too. A quest's stat reward is now that unit's own blessing (`uid`) for the next
  `run.blessingFights` fights.

## Acceptance criteria

- AC-1: a `boardStats` outcome or the Drill adds `{ stats, fights: blessingFights }` to `run.blessings`
  and leaves units' `bonus` alone.
- AC-2: a board unit's battle bonus adds every running blessing; a bench unit's does not.
- AC-3: each finished non-minigame fight takes one fight off every blessing; one at 0 is removed.
- AC-4: the detour result, the Drill, and choice cards that give board stats say "for the next 5 fights"
  (from config); the top bar shows "Blessed · N fights left" while one runs.
- AC-5: a save with malformed `blessings` is rejected.

Tests: `tests/blessings.test.ts`.
