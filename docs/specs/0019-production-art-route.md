# 0019. Production art: replace the code-built figures with real character art

**Date**: 2026-11-29
**Status**: Proposed (waiting for your decision on assets)

## Summary

Specs 0016 and 0017 pushed the KayKit chibi models as far as code can take them: distinct builds,
heads built from primitives, ink shading. The result still doesn't look like a production game, and
more shader or primitive work won't change that. The gap is the art itself: the bodies, faces and
clothing are simple shapes, and nothing was modelled or painted by an artist. This spec compares the
real routes and recommends one. Every route needs third-party art, so nothing is downloaded or
bought until you say yes.

## Where the art falls short (judged against production games in this genre)

- **Characters:** heads are spheres, cones and boxes, so faces have no sculpted features. Bodies are
  KayKit chibi meshes stretched by bone scales, so hands, feet and torsos stay toy-like. Clothing is
  rigid primitives that don't follow the body.
- **Animation:** good KayKit clips, but made for chibi proportions; long stretched limbs bend oddly
  in deep poses (noted in spec 0016).
- **Materials:** flat atlas swatches with no painted texture detail; the ink shading adds style, not
  craft.
- **Environment:** KayKit dungeon pieces, clean and cartoony under the grade.
- **What code can still do:** lighting, effects, UI, camera and animation timing. These are worth
  polishing, but only after the characters are real art, or they polish the wrong base.

## Options considered

### Option A: Quaternius Universal Base Characters + Modular Character Outfits (recommended)

Free, **CC0** (the same licence as the KayKit assets already in the repo), animated, in glTF.
6 base bodies in regular and heroic adult proportions, and a fantasy outfit kit of 12 outfits from 62
modular parts. These are real sculpted, rigged characters with adult proportions. The modular
outfits map onto the figure idea from spec 0016 (each character picks a body, a head and parts), so
distinctness carries over.

- **Cost:** free. **Licence:** CC0, no credit required. **Covers:** all 152 characters as combinations;
  the robots need their own parts (keep the current built ones, or find a matching mech kit).
- **Work:** a new rig mapping (their skeleton differs from KayKit's), clip retargeting or their own
  animation set, and rewriting `looks.figure` per character. About one focused spec of work.

### Option B: Synty POLYGON Dark Fantasy (and sibling packs)

A strong match for the gothic mood (plague doctor, witch, grave digger, hunters, skeletons, a dark
lord), a large polished library. **$199.99 single entity** on the Unity listing, or Synty's
subscription from about $30 a month. Files are made for Unity and Unreal, and glTF isn't confirmed,
so you'd convert from FBX. The licence text wasn't checked here; read it before buying.

### Option C: 2D hand-painted characters with Spine animation

Closest to Darkest Dungeon's own look. Packs exist (Moon Tribe's Dark Fantasy 2D pack at about $20,
LayerLab's undead units at about $7), but none covers a roster of 152 in one style, and shipping
Spine animation needs a Spine Essential or Professional licence. It would also mean a 2D battle view.
Realistically this route means commissioning an artist.

### Option D: Commission an artist

The only route to a fully original, consistent roster at production quality. It is the most
expensive and the slowest; the cost depends on 2D or 3D and the number of base designs.

## Recommendation

**Option A** (**Assumed** until you decide): it is free, CC0 like the current assets, adult and
artist-made, modular enough to keep every character distinct, and it stays 3D, so the battle code,
animation layer and ink shading carry over. If you want the gothic mood out of the box and can pay,
Option B is the upgrade; for a truly signature look, Option D.

## What happens next if you approve Option A

1. Download the two packs into `public/models/quaternius/` with their licence files (CC0).
2. Write the build spec: rig and clip mapping, a figure format on the new bodies, per character parts.
3. Move the roster over faction by faction, keep `tests/figures.test.ts` green, and re-measure the
   frame rate against spec 0018.

## References

- Quaternius, Universal Base Characters: https://quaternius.com/packs/universalbasecharacters.html
- Quaternius, Modular Character Outfits, Fantasy: https://quaternius.com/packs/modularcharacteroutfitsfantasy.html
- Synty, POLYGON Dark Fantasy: https://syntystore.com/products/polygon-dark-fantasy and
  https://assetstore.unity.com/packages/3d/environments/fantasy/polygon-dark-fantasy-low-poly-3d-art-by-synty-264560
- Moon Tribe, Dark Fantasy 2D Game Pack: https://moon-tribe.itch.io/dark-themed-2d-pack
- LayerLab, 2D Undead Characters: https://layerlab.itch.io/2d-undead-characters
