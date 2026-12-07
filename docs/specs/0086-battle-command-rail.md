# 0086. Battle command rail, no end-of-fight card

**Date**: 2026-12-07
**Status**: Accepted

## Summary

You picked option B ("Command rail") from the battle screen design round, with one change: no
victory card. The fight goes on to the map by itself 2 seconds after it ends, with no countdown.

## What it does

- One paper rail along the top of the fight holds everything you press or read about the whole
  fight: the battle title and floor, the two team bars (stretched to fill the middle), speed (1×
  4×), pause, Skip while the fight runs, then the menu and sound buttons. The window-corner menu and
  sound buttons are hidden during a fight, so they show only once, in the rail.
- Your synergies stay in a column on the left. Each chip shows its name; active chips keep their
  faction tint, the ones still building are smaller and quieter.
- The right side is one column from the rail to the bottom: the enemy synergies as a strip of icon
  chips on a plate, then the damage report filling the rest of the height. Hidden, the report leaves
  its "Damage" button in the column.
- When the fight ends there is no card. The victory or defeat sting plays and, 2 seconds later, the
  game dispatches `finishBattle`, as the Continue button did. There is no countdown. The Continue
  key (Enter) still moves on at once. While the game menu or settings is open the wait holds and
  starts over when the menu closes.

## Assumed

- The 2-second wait applies to every outcome (victory, defeat, the run ending, siege waves and
  minigame fights), since they all went through the same card and Continue.
- The gold, bounty, item and health lines that sat on the card are no longer shown in the fight.
  The map and the next screens show the new totals.
- The testing area keeps its own result strip (spec 0078).

## Files

- `src/ui/screens/BattleScreen.tsx`: the rail, the right column, the timer; the card goes.
- `src/ui/components/info.tsx`: `TraitChips` takes `named` to show each synergy's name.
- `src/ui/components/MenuButton.tsx`: the menu button, moved out of `App.tsx` so the rail can use it.
- `src/ui/App.tsx`: no corner buttons during a fight.
- `src/ui/styles.css`: the rail, the named chips, the right column; the outcome card rules go.
