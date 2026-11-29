# 0023. The sculptor: Marchwright's own character engine (pilot)

**Date**: 2026-11-29
**Status**: Superseded by 0024 (you judged the sculpted Genin "really bad")

## Summary

You asked for a character engine built from scratch, in a simple art style that still looks
good. The sculptor builds each figure in code: no downloaded models or textures. Three pilot units
(Marshal, Archmage, Genin) are sculpted; every other unit is unchanged until you compare.

## Style

Clean, toy-like figures: smooth clay forms (ellipsoids, tapered limbs, lathed robes and hats,
rounded plates), flat painted colours with a soft top-lit gradient baked in, a faint self glow so
shadows stay coloured, and a dark outline. No ink hatching (it muddied flat colour). Heads are
1.3x the body's scale so faces read at battle distance. The figures' data colours were picked dark
for the ink look, so they're lifted to a lightness band (`SCULPT_LIGHT`).

## Requirements

- **AC-1**: The pilot units render sculpted in battle, the library and portraits; idle, run,
  attacks, cast, hits, dodge, death and cheer play. Other units are unchanged.
- **AC-2**: Everything comes from the unit's data: build (head, chest, width, arms, height,
  hunch), head shape, jaw, eyes, brow, nose, ears, scar, hair, beard, mask, headwear, every garb
  piece and colour, cloth colours, and props (weapons, shields, capes sculpted too).
- **AC-3**: One merged skinned mesh per unit (one draw call plus its outline), cached per unit.
- **AC-4**: `npm run check` passes; `src/core` untouched; a battle holds about 60 fps.

## Decision

- `src/render3d/sculpt.ts`: `sculptFigure` adds parts in the kit skeleton's rest (T-pose) space,
  each with vertex colours and skin weights on `SCULPT_BONES`, and merges them. Held gear is
  sculpted in the idle stance and carried back to rest through its bone, so it sits in the hand.
- `src/render3d/models.ts`: `createSculptModel` binds the mesh to a bare copy of the kit skeleton
  (`kitSkeleton`), uses the kit's clips (`humanClips`) and hunch (`hunchOf`), and caches the
  geometry by unit id. `setSculpt(false)` draws the pilots on the kit again (comparison shots).
- `src/art/sculpt.ts`: `SCULPT_PILOT`, the units sculpted.
- **Assumed**: reuse the Quaternius skeleton and animation library (CC0). Animating in code was out
  of scope; the art itself is all code.

## Results

- Shots: `docs/art/sculpt/compare.png` (sculpted above, kit below), `pilot.png`,
  `battle-genin.png`.
- Battle (seed 11, the Genin sculpted): 690 draw calls over two frames (761 before), 58 fps
  unthrottled, 56 fps with the CPU throttled 4x.
- Bug found while building: sampling the idle stance on the live rig left it off its rest pose, so
  the first instance bound wrong and its parts flew apart when animated; the idle is now sampled
  on a throwaway copy.

## Next, if you approve

- Roll out to every human, then robots and skeletons (new body plans on the same parts).
- Tune per faction: palettes, armour sets, signature silhouettes.
