# 0069. Legend dock: the map legend as a row of seals

**Date**: 2026-12-06
**Status**: Accepted

## Summary

On the new scenic map (spec 0067) the legend still looked like a web form: a full-width strip with a
title line, a hint line and a row of flat pills. The user picked option H, “Icon dock”, from the
design-suggestions page (legend round): a centred dock of large seals floating over the land's bottom
edge.

## What changes

- The legend is a centred, rounded parchment dock (fit to its content, never under the menu corner).
- Each kind on the map is a button: its seal (40 px), its name under it with a dotted underline, and how
  many there are on this map as a red badge on the seal.
- No title or hint line; the button's name reads “Battle, 23 on this map” and the section is labelled
  “Legend: click a kind to light it up”.
- Unchanged behaviour (spec 0064): pointing at or focusing a kind shows the scout's report for it;
  clicking lights every place of that kind, clicking again shows all.
- Pressed kind: dark ink fill, cream text. Seals lift 3 px on hover, only without reduced motion.
- Phones (760 px and under): the dock spans the width and wraps; buttons shrink to 64 px.

## Files

- `src/ui/screens/MapScreen.tsx`: `MapLegend` takes `count`, drops the title and hint.
- `src/ui/legend.css` (new): the dock styles, overriding the strip in `styles.css` and the plate in
  `scenery.css`.

## Acceptance

- The legend shows one seal button per kind on the map with its name and count.
- Hover, focus and click behave as in spec 0064.
- No overlap with the menu corner; wraps on narrow windows.
- `npm run check` passes.
