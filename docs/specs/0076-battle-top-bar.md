# 0076. Battle controls: a slim bar at the top right

**Date**: 2026-12-06
**Status**: Accepted

## Summary

You asked to move the battle's playback bar from the bottom to the top, keep only 1×, 4×, pause and
Skip, move the Damage toggle to where the damage board hangs, and drop the progress line, the time and
the "?" help.

## What it does

- **Place.** The bar sits at the top right (`.battle-controls.battle-top`), level with the battle title
  and the team bars, above the enemy synergies.
- **Contents.** Speed 1× or 4× (key 1, and 2, 3 or 4 for 4×), pause (Space), and Skip (S). Once the
  fight is over Skip becomes "Victory: continue" or "Defeat: continue" (Enter), as before.
- **Gone.** The 2× speed, the progress line, the elapsed time and the "?" controls help.
- **Damage toggle.** With the damage board hidden, a "Damage D" pill shows where the board hangs, under
  the enemy synergies; click it or press D to show the board, and × or D hides it again.
- **Settings.** The starting speed offers 1× and 4×; a saved 2× starts at 1×.

## Assumed

- Top right, not centred: the team bars hold the top middle.
- Key 2 now picks 4× (it used to pick 2×), so any number key past 1 means fast.

## Verify

- In a battle at 1920×1080 the bar sits top right and overlaps neither the team bars nor the enemy
  synergies; D hides the board and shows the "Damage D" pill in its place; the pill brings it back.
- After Skip the bar shows the continue button.
