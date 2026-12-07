# 0084. Act map woods: standing trees in the wind

**Date**: 2026-12-07
**Status**: Accepted

## Summary

The woods on the act map were oval blobs of top-down crowns, each crown a random season colour, so
spring woods read as pink and green confetti and every wood looked alike. From the design round
(option J, "Wind through the wood") you picked standing trees of several kinds that sway in a gust, with
a little ground left between the trees.

## What it does

- Each wood has a lead kind (oak, beech, birch, cherry or pine); pines, poplars and birches mix in
  (`mixFor` in `src/ui/mapTrees.ts`). Trees stand side on, like the tower and mountains: round oak or
  beech, tiered pine, tall poplar, white-stemmed birch, pink cherry in spring. Winter strips the
  broadleaves to snowy twigs; pines keep their needles under snow.
- Trees sit on a 24 × 15 px staggered grid with 8–11 px trees, so each keeps a few pixels of ground
  around it. A faint forest floor follows the trees, not an oval.
- Woods are their own layer (`Scenery.woods`, the `map-woods` SVG above the land on the map and the
  title backdrop), so the sway never repaints the grainy land.
- Every tree is an `ml-tree` group that rotates from its foot. Every 14 s a gust runs west to east:
  each tree's delay is its x (`--d`). Off under `prefers-reduced-motion`.
- Trees still record `tree` items and occupy their ground, so houses and names stay off them and the
  battle arena (spec 0072) keeps its trees.

## Assumed

- The gust comes by itself every 14 s, like the map's clouds and birds; the map gets no "gust" button.
- The willow banks keep their single lollipop trees, and orchards keep their fruit trees.
- The map's existing falling petals, leaves and snow (air layer) stand in for the mockup's falling bits.
