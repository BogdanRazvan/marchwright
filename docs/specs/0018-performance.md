# 0018. Performance: fewer draw calls, no AO pass, portraits on demand

**Date**: 2026-11-29
**Status**: Accepted

## Summary

The game felt slow. Profiling showed the battle was CPU bound inside three.js's per object work
(about 1,300 draw calls a frame), and the library froze for seconds while it built a portrait for
every one of its 147 units. This spec cuts the work: the static arena is merged into a few meshes,
the ambient occlusion pass is gone, one material is no longer shared between skinned and rigid
meshes, and library portraits are only built for cards on screen.

## Requirements

- **AC-1**: The first battle of seed 424242 runs at about 40 fps or better with the CPU throttled 4x on
  the dev machine (it ran at about 24 to 31; after, 36 to 49 across runs).
- **AC-2**: The library settles (a second of frames under 40 ms) within 4 s of opening with the CPU
  throttled 4x (it took 14 s), and its steady frame rate stays near 60.
- **AC-3**: Nothing visible changes except the ambient occlusion, which the ink shading (spec 0017)
  already stands in for. Battle results don't change, and `npm run check` passes.

## Decision

- **Arena:** `mergeArena` in `src/render3d/arena.ts` merges the static arena into one mesh per material
  and shadow role, with the tile tints in vertex colours. Floors no longer cast shadows.
- **No GTAO pass:** it drew the whole scene again. Automatic quality step 1 now turns off bloom.
- **Skinned and rigid materials apart:** KayKit bodies and their props shared one atlas material, so
  three.js picked its shader program again for every object, every frame. The dresser now keeps a
  separate dressed material for each.
- **Portraits on demand:** `unitStage` builds a still only for cards on screen; the rest draw as they
  scroll into view.
- **Cheaper model building:** atlases are recoloured at 256 px (flat swatches), and a figure's
  finished head and garb groups are built once and cloned after that.

## Consequences

- No contact shadows from AO; the ink shading and baked creases carry that.
- A merged arena can't hide or move a single tile; nothing did.
