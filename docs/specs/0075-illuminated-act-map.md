# 0075. Illuminated act map: the land under the act as a manuscript page

**Date**: 2026-12-06
**Status**: Accepted

## Summary

The land under the act map (spec 0067) becomes a page from an illuminated book: vellum toned colours, a
paper grain, sepia ink outlines on fields, trees and houses, lollipop trees, and a red and gilt border with
lapis corner pieces. It also gains landmarks: a lake, a wizard's tower, two named towns with a church,
hamlets, fenced pastures with cows and sheep, a windmill, standing stones and orchards, with the lake,
towns, tower and the biggest wood named in the margin's small caps. The places, the roads between them and
the river stay exactly as they are.

## Context

You picked option I ("Illuminated manuscript") from the round of 30 act map designs
(https://claude.ai/artifact/HCt3YwGFnraupGT1aUfFvm), with three limits: do not change the places (the
nodes), change only the background map, and keep the river as it is now; the lake goes somewhere else
(in the mockup it fed the river).

Today `drawScenery` (`src/ui/mapScenery.ts`) scatters same sized fields, groves, houses and tufts around
the places and roads, and draws a river between two main lanes, with an optional mill (spec 0067). Winter
reads white on white. The battle reads the same items to build its arena (spec 0072).

## Requirements

**Acceptance criteria**:

- **AC-1**: Every season keeps its colours but toned toward vellum; the land carries a paper grain, and
  fields, trees and houses are outlined in sepia ink. Broadleaves are lollipop trees with an inked crown;
  winter pines are inked too. Winter fields read apart from the snow.
- **AC-2**: A red and gilt border runs round the land, with a lapis roundel and gilt star in each corner.
- **AC-3**: Each act map has, where there is room: one lake (frozen with skaters in winter, ducks in
  spring, a boat in summer, floating leaves in autumn), one wizard's tower, two towns (a church and five to
  seven houses), up to two hamlets, two or three fenced pastures with cows and sheep, a windmill whose sails
  turn, a ring of standing stones and orchards. Haystacks stand in some summer and autumn fields.
- **AC-4**: The lake, the two towns, the tower and the biggest wood carry names, drawn from seeded lists,
  never over a place or a road.
- **AC-5**: Nothing new stands on a place, a road or the river; the lake keeps clear of the river.
- **AC-6**: The places, the roads, the river's course and look and its bridges are unchanged: for the same
  input, the river path and bridges are the same as before this change.
- **AC-7**: The same seed draws the same land; the battle land (spec 0072) keeps working: town houses,
  pastures and orchard trees reach it as houses, fields and trees.
- **AC-8**: Moving parts (windmill sails) stop under reduced motion; `npm run check` passes.

## Decision

Restyle and extend `drawScenery` in place. Landmarks are placed first, in free ground found by the same
obstacle grid that keeps the scatter off places and roads, then marked as taken so the fields, groves and
houses fill around them.

## Rationale

You chose option I. Doing it inside the one generator keeps a single source for the map and the battle
land, keeps the seeded determinism, and leaves the places and roads layer (`MapScreen`) untouched.

## Feature design

- `LOOKS` colours (ground, clearing, fields, trees, tufts, roofs) are mixed toward vellum `#efe2c0`
  (22%, winter 12%); water and river edge keep today's colours.
- A fibre pattern over the land; field outlines in `#4a3521` ink.
- Landmark placement: seeded candidates inside the box (30 px in from the edge), accepted when a ring of
  points round the landmark is free of places, roads and earlier landmarks, and far enough from the river.
  Order: lake (largest size that fits, shrinking), towns, tower, windmill, stones, hamlets, pastures.
- Items (spec 0072): town and hamlet houses are `house`, pastures `field` (with size and turn), orchard
  trees `tree`. The lake, tower, windmill, stones and animals are map only for now.
- Names: seeded from short lists (lakes "Hollin Mere", "Greywater"...; towns "Thornby", "Ashford"...;
  towers "The Spire"...; woods "Hob Wood"...), in IM Fell English SC with a vellum halo.
- Windmill sails live in the air layer with class `ml-sail` (turning only with no reduced motion
  preference).

**Value sourcing**

| Value                 | Source                                 |
| --------------------- | -------------------------------------- |
| Season, version       | `pickScene(seed, act)` (spec 0067)     |
| Landmark spots, names | `hash(seed, act, k)` seeded generators |
| River, bridges        | unchanged code in `drawScenery`        |

## Build plan

1. Vellum tones, grain, inked fields, lollipop and inked trees, border, satisfies **AC-1**, **AC-2**.
2. Landmark placement and drawing, names, satisfies **AC-3**, **AC-4**, **AC-5**.
3. Items for the battle, the windmill sails, tests, satisfies **AC-6**, **AC-7**, **AC-8**.

## Revision: fields seen from the air (2026-12-06)

You asked for fields like farmland from a plane, without the clusters of overlapping rectangles. The
scattered field rectangles are gone. The land is now split into farm blocks (seeded, about 210 px apart,
each with its own turn); each block is cut into long strips, and each strip into parcels that share their
edges, with a thin line between them. Parcels take crop colours per season (greens, golds, ploughed earth;
snow in winter) and a row texture turned with their block. The patchwork runs under the roads, like real
farmland, and keeps off the places, the river and the landmarks; about one block in five stays open as
meadow, where the woods grow. Only parcels clear of roads too reach the battle land as `field` items.

## Revision: woods, mountains, hills and clouds (2026-12-06)

You asked to fix the tree clusters and to show elevation and clouds. Woods are now seen from above: crowns
packed on a loose grid inside a wobbly ellipse, one inked outline round the whole canopy and one shadow
under it (pines stay single and packed in winter); they grow in the meadow blocks the fields leave open.
Each map also gets, where there is room, one named mountain range (far small peaks behind tall near ones,
lit west faces, shaded east faces with gullies, snow on the tallest and on all in winter; names like
"Crag Moor"), up to four knots of rolling hills with hachures, and white inked clouds drifting in the air
layer over their shadows, stopping under reduced motion like the shadows. All map only; trees still reach
the battle land.

## Consequences

- The map land carries more shapes; the land string grows, built once per act map.
- The battle arena does not yet show the lake, tower, windmill or animals.

## Follow-up

- Show the lake, tower, windmill, stones and herds in the battle land (spec 0072).
