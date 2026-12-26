# 0079. Title screen: the menu as paper places on the act map

**Date**: 2026-12-07
**Status**: Accepted

## Summary

You picked option K of the title screen round (https://claude.ai/artifact/Hw6d5JZBvKWRa7SMRz4dzs) and
asked for an overlay because the map behind it was too colourful. The title screen was the last screen
from before the paper places, the Fight flag and the illuminated map; it now matches them.

## What it does

- Behind: a real act map (act 1, seed 3: spring with a river), drawn by the map's own scenery, roads and
  places (`TitleMap` in `src/ui/screens/TitleScreen.tsx`), still and out of reach.
- The overlay: the land and places are desaturated (`saturate(0.55)`) and a vellum wash lies over them,
  strongest behind the menu (`.title-wash`).
- The title sits on a paper plaque; a dropped-save notice shows under it with a red rule.
- The menu is a road of raised paper places joined by a dashed track: Continue (only with a save, gold,
  with the red "here" flag), New run, Character library (L), Testing area, Run history, Settings. Each has
  its own tint and line icon and its name on a paper label, so colour never carries meaning alone.
- New run with a save asks first ("Yes, start fresh" / "Keep my run") instead of the old note.
- (Since 2026-12-26 the seed is in the New run panel, spec 0162.) The seed sits on a paper strip at the foot: "Seed for a new run", digits only; the New run place shows
  the seed when one is typed.
- `PaperPlace` takes an optional `color` and icon (`children`) for places that are not map kinds.

## Assumed

- The backdrop is a fixed map, not the saved run's own map (the title does not load the save's map).
- The embers and the marching silhouettes are gone; the map is the scene now.
- The game draws on a scaled stage, so there is no separate phone layout.
