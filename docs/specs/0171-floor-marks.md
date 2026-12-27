# 0171. Faction and class marks painted on the board

**Date**: 2026-12-27
**Status**: Built 2026-12-27 and kept (the user picked option E, "Painted on the tile", out of 12)

## Why

Each unit on the prepare board had its two icons on a white pill under its feet. The pill was brighter than the
unit, covered its feet and touched the unit in front.

## What changes

- The marks lie flat on the square, on the side nearest the viewer: the faction's round coin on the left, the class's
  square tile on the right. Units stand in front of them, so a mark never covers a unit.
- They move with the unit, leave with it while it is carried, and are a little smaller on the bench.
- When the view is turned, they jump to the side of the square that faces the viewer, so they are never upside down.
- A boss has no class, so it has one coin: larger, and on the side its escort does not stand on.
- Item icons sit higher on the unit, clear of its class mark.
- As before, they show before a fight only.

## How

`src/render3d/floorMarks.ts` draws `TRAIT_MARKS` (spec 0168) to textures; sizes are in `FLOOR_MARKS`. The marks are in
the effects scene, over the glow of upgraded units, which washed them out. `tests/floorMarks.test.ts` covers the
turning and the fit in the square and on the bench seat.

## Known limits

On a full board a unit can hide part of the marks of the unit behind it.
