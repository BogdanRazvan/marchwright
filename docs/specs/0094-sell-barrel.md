# 0094. The sell barrel

**Date**: 2026-12-07
**Status**: Accepted

## Summary

Selling a unit meant dragging it onto the recruit band across the board. Nothing said the band sold
units or what they paid, and the band turned dark red under a carried unit. You asked for a pile to the
right of the bench to drop units on, and picked option K ("Barrel with a gold forecast") from the design
suggestions, adding a splash when a unit drops in.

## What it does

(Round 2, same day: you asked for a real barrel built with the engine, a light while a unit is carried,
a splash with sound, and units selling for what they cost. Round 3: a bigger barrel (`BARREL_LOOK.scale`
1.45) with a bigger drop area, and the lineup camera frames it with its label. Round 4: the picked unit's card with its Sell button is
gone; clicking the barrel or its label sells the picked unit.)

- The engine builds a stave barrel of water a slot and a third past the bench's last place
  (`buildSellBarrel`, `src/render3d/barrelLook.ts`, tuned in `BARREL_LOOK`): flat-shaded staves, three
  iron hoops, a rim and the water, through the world ink patch like the bench.
- `SellBarrel` (`src/ui/components/SellBarrel.tsx`) is only its hit area and label: `Board3D` takes it as
  `benchEnd`, and `BattleView3D.setBenchEnd` keeps it over the barrel every frame, as tall as the barrel
  on screen. Clicks and drops on it never reach the board.
- While a unit is carried the barrel lights (a pulsing gold ring on the ground, the wood glowing), brighter
  with the unit over it (`setBarrelLit`).
- Drop a unit in it, or pick a unit and click it, to sell that unit (`sellUnit`). It splashes
  (`splashBarrel`): water thrown up and falling back, foam, a ripple on the water and a squash of the
  barrel, with a `splash` sound (`src/audio/sfx.ts`) and the coin; the gold rises from the barrel.
- A unit sells for what it cost (`units.sellRefund` 0.7 → 1), to experiment with.
- While a unit is carried or picked, the barrel reads "Sell for" its price and your gold reads what it
  comes to after the sale ("24 → 25"). Your last unit can't be sold, so it shows no forecast then.
- The recruit band, the rail and the bottom dock no longer sell.

## Assumed

- The full prep layout only. The warband panel keeps its own "Drop a unit here to sell it" zone.
- No confirm: a sale is one drop or one click, as in the mockup.

## Tests

None new: the barrel is UI only, and `sellUnit` has its tests. Checked in the running game (drag onto
the barrel, pick and click, the forecast, the splash).
