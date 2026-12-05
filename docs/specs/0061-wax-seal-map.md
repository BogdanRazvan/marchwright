# 0061. Wax and string: the map's places and roads

**Date**: 2026-12-05
**Status**: Accepted

## Summary

The act map is drawn as a commander's war table: every place is a wax seal pinned to the parchment,
and every road is a string between two pins. Picked from sixteen options on the design comparison
page (option K, 2026-12-05). Map screen drawing only.

## What changes (map screen only)

- **Places:** each place is a wax seal in its kind's colour (`nodeColors`), with an irregular rim that
  is the same for a place on every load (drawn from its id), a pressed inner disc, the kind's glyph in
  the middle and a brass pin on top. The glyph is the node art (`src/assets/nodes/<type>.svg`) without
  its round token: `nodeGlyphUrl` in `src/assets/manifest.ts` cuts it out, so the node art stays the
  one source.
- **Roads:** each road is a string that sags a little between its two seals, with a soft shadow.
  Four looks: closed (pale, thin), still reachable (sepia), open from where you stand (gold thread)
  and walked (taut red string, no sag).
- **Parchment:** faint survey grid lines every 80 px under everything.
- **Kept as is:** the gold ring on open places, the red ring on a pointed place, the visited ring, the
  flag, promise marks, toll coins, the card, what a pick gives up (faded), one click to march.

## Not in this change

- Map generation, lanes and act data.
- The card, the hint line and the top bar.

## Acceptance

- Every place on the map is a seal in its kind's colour with its glyph; no round token art is drawn.
- Walked roads are red and straight; roads out of where you stand are gold; reachable roads sepia;
  the rest pale.
- Past places you did not take stay faded and grey; pointing at an open place still lifts it and
  fades what it gives up.
- `npm run check` passes.
