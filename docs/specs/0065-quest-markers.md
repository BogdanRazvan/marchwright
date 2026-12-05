# 0065. Quest markers: a glowing “!” over your promises

**Date**: 2026-12-05
**Status**: Accepted

## Summary

The places that hold one of your promises stand out on the act map: a “!” marker floats over them with a
warm glow, and the place itself is drawn at full strength with the golden halo. The user asked for the
quests to be better highlighted, “maybe also a ! with a glow”.

## What changes (map screen only)

- **Which places:** the elite your bounty names (while you hold the bounty), the shop your caravan's cart
  is bound for (while you carry it), and your quest camp (while a unit is away). Not once you have walked
  through it. A bounty or caravan target you have not taken keeps only its ring (spec 0063).
- **The marker:** a pin-shaped badge above the place in the promise's colour (bounty red, caravan gold,
  camp green) with an ivory “!”, an ink outline and the golden halo, over a soft gold glow. It bobs and
  the glow breathes (1.8 s) unless the player prefers reduced motion. Its tooltip names the promise.
- **The tent is gone:** the small tent on a quest camp's top left (spec 0059) is no longer drawn; the
  camp shows only while a unit is away, by its green “!”. The texts that named the tent now name the “!”.
- **The place:** never faded like other places ahead, and it carries the golden halo the open places use.

## Acceptance

- Holding a bounty, a caravan or a unit away puts one glowing “!” over its place, and none elsewhere.
- The marked place is at full opacity with the halo.
- `npm run check` passes.
