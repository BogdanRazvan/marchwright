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
- **Random even match.** Puts two close teams of the chosen size (1 to 8 a side) on the board at once,
  with no fights first. It draws from a bank of matches proven close (40 to 60% over 100 or more
  fights) on the current balance; with none of that size, it uses the match model's guess and says so.
  The **Random items** checkbox (on by default) gives the random teams 0 to 2 combined items a unit;
  off, they carry none, and the bank keeps its own item-less matches for that.
- **Match model** (`src/ui/matchModel.ts`). A unit's strength is √(effective health × damage per second)
  from its stats with items and synergies, times a learned factor for its kind and each item; a side's
  chance is σ(k · ln(S_you / S_enemy)). Measured: random fights are mostly one-sided (85% of random 5 a
  side matches end above 80% for one side), the stats alone pick the winner of those 83% of the time,
  but they can't find the rare even ones, hence the bank.
- **Learning from misses.** After every batch of 50 or more fights the report shows the prediction, the
  measured rate and, when they differ by more than 10 points, why: the side the model underrated and the
  units that did far more or less than their share of strength said (work = damage dealt + healing +
  half the damage taken). The model takes one logistic regression step from it, and the miss is logged
  in the model file. A batch of 100 or more fights adds the line-up to the bank when it was close and
  drops it when it wasn't.
- **Save fight stats.** Appends the last batch (both line-ups with items and cells, seeds, win rate,
  prediction and reason, the per unit table) to `docs/playtest/fight-stats.md`, through a dev server
  endpoint (`src/tools/testingSaves.ts`, `npm run dev` only); without it the entry downloads as a file.
- **Files.** `docs/playtest/match-model.json` (the model and its latest misses) and
  `docs/playtest/even-matches.json` (the bank) are read and written by the testing area through the same
  endpoints, with this browser's storage as the fallback. `npm run match-model` trains the model on
  random fights and refills the bank (12 per size, with items and without; a few minutes); run it after a balance change, as a
  bank match measured on another balance is not used.
- **Remembered.** The setup is kept in `localStorage` (`marchwright.testing`); on load, unknown units or
  items and off-board cells are dropped.

## Code

`src/ui/testing.ts` (setup edits, battle input, batch tally), `src/ui/screens/TestingArea.tsx`,
`src/ui/testing.css`; overlay `'testing'` in the store, opened from `TitleScreen`. Tests:
`tests/testing.test.ts`.

## Assumed

- Open ground only (no terrain), no run bonuses or enemy floor scaling.
- The model and the bank are committed files, so every session (and the agent) sees what was learned.
- "Not close" means more than 10 points from the prediction, or from 50% for the bank.
- Title screen only, not the pause menu during a run.
