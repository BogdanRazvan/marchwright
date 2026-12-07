# 0092: No fight is one on one

Status: built (2026-12-07)

## Why

A fight of one unit against one unit is a coin toss on a single matchup, with nothing to place and no
team play. The rule: a fight is 2 against 2 or 3 against 3, never 1 against 1. Fighters may carry items,
and the screen before the fight shows them.

## What

- **Band duels (spec 0087).** The duel's size is rolled from `encounter.duelSizes` (2 or 3). A roll without
  a size (an older save) duels 2 against 2. The one on one wording is gone.
- **Tavern brawl.** Your strongest units against the house team, as many on each side, the size rolled from
  `minigame.brawl.sizes` (2 or 3). The house champion is an elite one star above the floor's cap and
  carries a tier 1 item; the rest are elites at the floor's stars. All get the floor's scaling. A win pays
  the gold once and gives each brawler the attack; a loss wounds each. With fewer units than the house
  fields you cannot step in.
- **Gauntlet.** One unit against waves of 2, 3 and 4 (was 1, 2 and 3), same budgets. When a wave's budget
  fields fewer than its count, its weakest unit steps in again.
- **Items shown.** `CarriedItems` (`src/ui/components/info.tsx`) puts a figure's items under its portrait,
  with tooltips: band members on the event screen, both sides of the brawl, gauntlet waves and your units.

## Checks

- `tests/minigames.test.ts`: the brawl fields 2 or 3 a side, the champion carries an item, a win pays each
  brawler, a loss wounds each, one unit alone cannot brawl; the gauntlet never fields a wave of one.
- `tests/places.test.ts`: a duel without a size is 2 against 2.
- Bot win rate over 300 runs: 25.3% before, 25.3% after.
