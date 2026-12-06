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

- **One scale.** Map offsets and sizes both turn into board cells at 6.5 map pixels a cell
  (`PX_PER_CELL`), so every field keeps its map size and place and lies against its neighbours as on the
  act map. The place's clearing on the map (its 36 pixel ring) lands just past the board's edge, so the
  board sits in it; nothing is pushed outward any more.
- **Fields.** A field that meets the board, a road, the river meadow, the farm or a field laid before it
  has only the edge that meets it trimmed back, a quarter cell at a time; its other edges stay where the
  map has them. One that would drop under 2 cells a side is left out. More than half the fields are laid
  whole, exactly as the map's parcel.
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

- **Every parcel.** The act map sends every parcel of its patchwork to the battle, not only the ones clear
  of roads, so the fields lie together as on the map; roads stand a little above the land and run over the
  fields they cross (with a gap in a winter hedge), as the map draws them.
- **River.** Both ends run on straight, past the ground's edge, so the river never stops in view.
- **Level water.** The river lies level across its width at the highest ground under it (the highest over a
  few points along it), lit as flat water, so it never twists into stripes of light and shade on bumpy
  land; a bridge deck always clears it.
- **Fish.** While the river is open, up to four fish leap from it now and then (every 7 to 13 seconds
  each), drawn 2.6× life size so a leap reads from the camera, in a short arc with a splash ring where they leave and land, each time from another stretch
  of water away from the board and bridges.

## Assumed

- Several houses far apart still merge into one farm (the design card's trade off).
- Fields keep the map's own parcels at their true size, rather than a new fan of fields generated around
  the farm, so the land follows the map.
- First built with fields grown 2.6× past their places' scale; you pointed out the fields no longer
  matched the map's sizes or lay together, so one scale replaced it.
- The prepare camera's view is hard coded from its default orbit (azimuth 58°, pitch 38°); a player who
  turns the camera sees the farm from elsewhere.
- Places with houses but no clear spot in view (about one in seven) show no buildings.

## Verify

- A few battle places in a run: the fields are large and few, the farmstead stands by a road away from
  the river, the river has its meadow, reeds and willows, and roads run out of view.
- `tests/mapLand.test.ts`: nothing on the board, nothing tall in front, no two fields overlap, the farm
  stands clear of the water, fields stay clear of the meadow and keep their map size, roads and the river
  run past the view. `tests/landFish.test.ts`: fish leap now and then, low, and never from ice.
