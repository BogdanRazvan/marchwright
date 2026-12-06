# 0077. Land arenas at battle scale: one farmstead, big fields, a proper riverbank

**Date**: 2026-12-06
**Status**: Accepted

## Summary

You picked option C (one farmstead) with D's riverbank from the arena land design round
(https://claude.ai/artifact/SQdy2ZaS1FUbo4vRjbiaU8). The battle board stands on a very zoomed in piece of
the act map, so the land around it must read at that zoom: a few big fields instead of scattered patches,
the houses gathered into one farm by a road and well away from the water, a green meadow with reeds and
willows along the river, a bridge on stone, and roads and river that run out of the view instead of
stopping in the grass.

## Why it looked wrong (spec 0072)

- `spotFrom` moved each map thing out by the board scale but kept a field's map size, so fields came out
  as small patches far apart.
- A house kept its map spot; a small gap to the river on the map became a few steps at battle zoom.
- Roads and the river kept only the points within `LAND_REACH` (plus a little), so they ended in the grass.

## What it does

- **Zoom.** The map is read at 8 map pixels a cell (was 14), out to `LAND_REACH` 140 pixels, so what stands
  near the place comes closer and grows. Places and sizes scale alike.
- **Fields.** A map parcel is a long thin strip, so its size grows a further `FIELD_GROW` (2.6), up to
  `FIELD_MAX` (16) cells a side; the biggest are laid first. A field that meets a road, the meadow, the
  farm or another field shrinks in small steps until it fits (never under 2 cells a side); one that still
  covers the board's edge is left out. Half the fields now cover 30 cells or more.
- **Farmstead.** Every house near the place becomes one farmstead (`farmstead` in `arenaLand.ts`): a
  cottage and a barn on a packed yard, a well, two haystacks, a post and rail fence and a small orchard
  behind, at 80% of a cottage's scale. It stands beside a road, facing it, at least `FARM_DRY` (6) cells
  from the river, clear of the board and the strip in front of it, and where the prepare camera shows it
  (the board's flank, away from the recruit cards and the screen's edge); the spot nearest to where the
  houses were wins. With no road spot that fits, it takes the nearest clear spot in view, facing the board.
  The mill stays a mill.
- **Riverbank.** A meadow of `MEADOW` (2.5) cells runs along both banks with no fields or buildings in it;
  reed clumps stand on the banks and willows every few cells (no willows in winter, pale reeds). The
  bridge rests on stone abutments at both banks.
- **To the edge.** Roads and the river keep their map points out to `LAND_EDGE` (26) board units, and a
  road's far end runs on in its own direction to there, so no road stops in the grass.

## Assumed

- Several houses far apart still merge into one farm (the design card's trade off).
- Fields keep the map's own parcels (grown), rather than a new fan of fields generated around the farm,
  so the land still follows the map.
- The prepare camera's view is hard coded from its default orbit (azimuth 58°, pitch 38°); a player who
  turns the camera sees the farm from elsewhere.
- Places with houses but no clear spot in view (about one in seven) show no buildings.

## Verify

- A few battle places in a run: the fields are large and few, the farmstead stands by a road away from
  the river, the river has its meadow, reeds and willows, and roads run out of view.
- `tests/mapLand.test.ts`: nothing on the board, nothing tall in front, no two fields overlap, the farm
  stands clear of the water, and fields stay clear of the meadow.
