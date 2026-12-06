# 0074. Fight flag: the prepare controls move under the recruit cards

**Date**: 2026-12-06
**Status**: Accepted

## Summary

You picked option S ("Clash, with a paper tag") from round 4 of the design suggestions for the prepare
corner (https://claude.ai/artifact/GTsGbeTHTCdMQBPPYNy7Xs), with three changes: smaller swords, the word
Fight shown as a flag, and everything moved from the bottom right corner to a row just under the recruit
cards, with the swords under the middle of the cards. The black and gold Fight button and the faded slot
button go away.

## What it does

- **Place.** A row under the recruit band (`.prep-muster`, inside `.prep-shop-top`), as wide as Lock, the
  cards and Reroll, so its middle is the middle of the cards. Your items stay beside Reroll.
- **Fight.** A red swallowtail flag reading "Fight" in the display letters, over two small swords held
  apart in a V. Click it (or press Enter) and the blades swing in and strike, a spark shows where they
  meet, and the fight starts (spec 0070's handoff). No Enter label on it.
  Reduced motion (the system setting or the game's own) skips the swing.
- **Gold.** Your gold on a slim paper pill ("10 gold"), just left of the "Your line" pill at the top.
- **Board slot.** In the "Your line 3/3" pill, right after the count: a small "+1 ⊙6" chip on the pill's
  dark glass, beside the number it raises. Short of gold it goes dashed with the price in red, and its
  label and tooltip say how much more gold you need. With every slot bought it is gone.
- **Warnings.** On the right: the boss warning, the "Only these fight" list and the full bench notice.
  The "?" key list is gone from this row (the edge layout and the puzzle dock keep theirs).
- **Other layouts.** The puzzle board (no recruits) keeps its dock, with the same flag. The recruits on
  the edge layout (`RECRUITS_AT = 'edge'`) keep the corner. The shop screen gets the same row, with a
  Leave flag in the middle: the same flag in sepia ink, a road arrow under it in place of the swords.

## Data

Nothing new. Gold is `run.gold`; the slot price is `nextSlotPrice` (`config.run.extraSlotPrices`).

## Timing

`CLASH_MS` (380 ms) in `src/ui/fightHandoff.ts`: the swing, then `startFight` and its 240 ms slide.

## Assumed

- The Leave flag is sepia, not red, so it never reads as Fight.
- The flag needs no wave animation; it stands still.

## Verify

- Prepare screen at 1920×1080 and 1280×720: the flag sits under the middle card, nothing overlaps the
  cards, and the row reads on the pale land arenas.
- Click the flag and press Enter: the swords clash, then the fight starts. With reduced motion it starts
  at once.
- 3 gold with a 6 gold slot shows "3 more gold"; with 17 gold the slot buys and the line grows.
