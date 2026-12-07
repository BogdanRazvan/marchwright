# 0094. The sell barrel

**Date**: 2026-12-07
**Status**: Accepted

## Summary

Selling a unit meant dragging it onto the recruit band across the board. Nothing said the band sold
units or what they paid, and the band turned dark red under a carried unit. You asked for a pile to the
right of the bench to drop units on, and picked option K ("Barrel with a gold forecast") from the design
suggestions, adding a splash when a unit drops in.

## What it does

- A drawn barrel stands just past the bench's lower end on screen (`SellBarrel`,
  `src/ui/components/SellBarrel.tsx`). `Board3D` takes it as `benchEnd`, and `BattleView3D.setBenchEnd`
  keeps it a slot and a half past whichever bench end sits lower on screen, every frame, as it does the
  rail. Clicks and drops on it never reach the board.
- Drop a unit in it, or pick a unit and click it, to sell that unit (`sellUnit`). It splashes: droplets
  thrown up from the water, a ripple, the gold rising. With reduced motion only the gold shows.
- While a unit is carried or picked, the barrel reads "Sell for" its price and your gold reads what it
  comes to after the sale ("24 → 25"). Your last unit can't be sold, so it shows no forecast then.
- The recruit band, the rail and the bottom dock no longer sell.

## Assumed

- The full prep layout only. The warband panel keeps its own "Drop a unit here to sell it" zone.
- No confirm: a sale is one drop or one click, as in the mockup.

## Tests

None new: the barrel is UI only, and `sellUnit` has its tests. Checked in the running game (drag onto
the barrel, pick and click, the forecast, the splash).
