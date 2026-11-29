# 0022. Character building engine

**Date**: 2026-11-29
**Status**: Accepted (built in an unattended `--auto` run; decisions marked Assumed)

## Summary

You showed two templar units that looked exactly alike: the free Quaternius kit (spec 0021) has
two bodies and two outfits, and units differed only by a whole-outfit tint. This engine composes
each human from data every unit already has (`looks.figure`, spec 0016), so units of a faction
read apart by silhouette and colour, while keeping the kit's artist-made quality.

## Requirements

- **AC-1**: Every outfit shows two colours: a main cloth and a second cloth (trousers, hood or
  vest). Leather and metal keep their paint.
- **AC-2**: Skin shows the unit's own tone, with the kit's painted shading kept.
- **AC-3**: Body shape follows the figure's build: head size, chest and shoulders, arm size,
  overall width and height, and a hunch of the upper spine.
- **AC-4**: No two humans of a faction share outfit, colours, hair, skin, shape and gear
  (`tests/humans.test.ts`).
- **AC-5**: `npm run check` passes; `src/core` untouched; a battle holds about 60 fps.

## Decision

- **Assumed**: build on the Quaternius parts (recolour, reshape, recombine) rather than generate
  characters in code, since code-drawn looks were rejected three times.
- Cloth masks `public/models/quaternius-humans/T_{Ranger,Peasant}_Mask.png` (red main cloth,
  green second cloth), made from the kit's textures by colour clustering. The shader paints each
  region in the unit's colour times the texel's brightness over the region's mean, so folds stay.
- Colours (`src/art/human.ts`): main from the figure's first cloth garb (or the unit's hue); second
  from another garb colour that differs in hue or lightness, else a neutral picked by id. Both are
  held to a lightness band and saturation of at most 0.55 (dyed cloth, not neon).
- Skin: the material colour is the unit's tone; the shader divides the texture by its mean colour.
- Shape (`shapeOf`, `SHAPE_SPAN`): each build number maps from its range in `BUILD_RANGES` onto a
  span. Bone scales: `spine_01` (width: belly, hips and all above), `spine_03` (on to the chest
  size), `neck_01` (undoes both), `Head`, `upperarm_l/r`. The model root scales uniformly by height
  only, so swinging limbs and gear never shear. Helmets and hats are sized for the head scale.
  Hunch leans `spine_02` after each mixer update (the model's `pose`/`unpose`). The kit clips'
  scale tracks are dropped so the bone scales hold.

## Review (2026-11-29)

A fresh review found: a non-uniform root scale was read back as one number by the battle view
(wrong height in battle) and sheared animated limbs; helmets ignored the head scale. Fixed by the
uniform root with width in the spine bones, and head-scaled helmets.

## Results

- Shots: `docs/art/engine/` (templars, empire, rangers, battle).
- Battle (seed 11): 761 draw calls over two frames, 58 fps unthrottled, 52 fps with the CPU
  throttled 4x.

## Follow-up

- Only two outfit cuts; the paid Quaternius tier (12 outfits, more bodies) would add the most variety.
- Masks are colour-clustered, so a few leather pieces next to dark cloth take the second colour.
