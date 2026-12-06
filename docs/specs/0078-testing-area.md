# 0078. Testing area: a fight simulator from the title screen

**Date**: 2026-12-06
**Status**: Accepted

## Summary

A "Testing area" button on the title screen opens a sandbox for balance checks: any units against any
units, with any items, watched as a real fight or run many times for a win rate. It never touches a run
or its save.

## What it does

- **Units.** A list of every unit, Recruits (pool `player`) or Foes (pool `enemy`), filtered by stars,
  faction and name. Summons are left out: they are made in a fight, not placed.
- **Synergies.** Each side's synergies (the battle's trait chips, with their tooltips) stand beside
  its half of the board: yours on the left by the bottom half, the enemy's on the right by the top half.
- **Drag and drop.** Drag a unit from the list onto a cell to place it (onto a unit: it replaces it,
  items kept); drag a placed unit to another cell to move it (onto a unit: the two swap); drag it back
  onto the list to remove it. The cell under the drag lights up; the list turns red for a removal.
- **Board.** The 8 × 8 board in 2D: the top four rows are the enemy's, the bottom four yours. Pick a unit,
  click cells to place copies; click a placed unit to pick it, then a cell to move it (onto a unit: the
  two swap). Right-click or Delete removes it. Placing onto a taken cell swaps the unit there for the pick.
- **Items.** The picked unit's slots (`config.run.itemSlots`), filled from every item (all, components,
  combined, search); click a slotted item to take it off.
- **Stats.** The picked unit's full card (as in the library) shows under the item slots: a placed
  unit's stats count its items and its side's synergies; a unit picked in the list shows its bare stats.
- **Tools.** Mirror your side onto the enemy's (or the other way), swap sides, clear your side, clear the
  enemy side.
- **Watch fight.** The fight plays on the chosen arena with the battle screen's HUD: synergies, the
  damage board, the unit inspector, 1× / 4×, pause, skip, Again (same units, new dice), Back (Esc).
  A blank seed is random; a typed seed replays the same fight.
- **Simulate ×50 / ×200 / ×1000.** Runs the fights with seeds `seed .. seed + n - 1` on the main thread in
  14 ms slices (a progress bar, Stop), then shows your win rate, the mean fight length and per unit
  means of damage dealt, taken, healing and how often it was standing. Any edit stops a running batch.
- **Random even match.** Builds two random teams of the chosen size (1 to 8 a side; 1 or 2 star
  recruits, 0 to 2 combined items each, melee in front, ranged behind) and keeps trying enemy teams
  until your side wins about half the fights. Each try is measured over 24 fights; the best so far gets
  one unit rerolled (or, 30% of the time, a whole new team). A try within 6 points of 50% is measured
  again over 100 fights and counts only if it holds. It stops after 80 tries, keeping the closest, and
  says how many it tried and the win rate it measured. Any edit stops it.
- **Remembered.** The setup is kept in `localStorage` (`marchwright.testing`); on load, unknown units or
  items and off-board cells are dropped.

## Code

`src/ui/testing.ts` (setup edits, battle input, batch tally), `src/ui/screens/TestingArea.tsx`,
`src/ui/testing.css`; overlay `'testing'` in the store, opened from `TitleScreen`. Tests:
`tests/testing.test.ts`.

## Assumed

- Open ground only (no terrain), no run bonuses or enemy floor scaling.
- Title screen only, not the pause menu during a run.
