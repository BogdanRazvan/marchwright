# 0067. Map seasons: a living land under the act map

**Date**: 2026-12-06
**Status**: Accepted

## Summary

The act map no longer sits on an empty beige war-table with survey lines. It sits on a land seen from a
hawk's height: patchwork fields, copses, farmhouses and a river with plank bridges where roads cross it,
with cloud shadows sliding over and birds crossing. Each run has a season (spring, summer, autumn or
winter), and each act's map is one of that season's four versions. The user picked all sixteen from the
design-suggestions page (round 3) and asked for a random season per run and a random map from it.

## Decisions

- **Season per run, version per act:** both come from the run's seed (the act index added for the
  version), so reloading a run shows the same land and two runs rarely match. No save change.
- **The four versions** (same in every season):
  - Highland river: the river runs between two neighbouring rows of places, always inside the three main
    lanes, never out past a side branch at the top or bottom (which rows is random per map).
  - Willow river, low lane: a wider river in the lowest gap inside the main lanes, trees along both banks.
  - Mill river: the highland river with a water mill on a free stretch of bank, its wheel turning (still in
    winter, when the river is frozen).
  - The season's light: misty morning (spring), golden hour (summer), harvest dusk (autumn) or blue
    twilight (winter) over the highland river.
- **The seasons:** spring has young green fields, blossom trees, falling petals and swallows; summer wheat
  and green fields, a barge, fish rings and a hawk; autumn stubble and ploughed fields, orange copses,
  falling leaves and a V of geese; winter snow-covered fields, snowy pines, a frozen river, snowfall and
  crows; its fields are edged by snowy hedgerows.
- **The land is generated around the map:** every field, tree, house and the river's course keep clear of
  the places and roads; a soft clearing runs under every road; a road over the river gets a plank bridge.
  The lane-crossing bridges of spec 0062 are no longer drawn (the river's bridges replace them), and the
  survey grid is gone.
- **Layers:** the static land is its own SVG under the map, cloud shadows a second one, and the moving
  things (birds, falling petals, leaves or snow, the barge, fish rings, the mill wheel) a third over the
  map that ignores the pointer. The map's own SVG keeps the places and roads on a clear background.
- **Motion:** all scenery motion stops under `prefers-reduced-motion`.
- **Readability:** the margin status and the legend sit on parchment plates so they read on any land.

## Files

- `src/ui/mapScenery.ts`: the seasons, versions and the seeded land generator (pure: strings in, SVG out).
- `src/ui/scenery.css`: scenery styles and motion.
- `src/ui/screens/MapScreen.tsx`: draws the three layers; drops the survey grid and lane bridges.

## Acceptance

- A run's map shows a season's land; the same run always shows the same land for an act.
- Over many seeds all four seasons and all four versions appear.
- No field, tree or house centre sits on a place or a road.
- Reduced motion stops every scenery animation.
- `npm run check` passes.
