# 0007. Farm Animals horse

**Date**: 2026-11-28
**Status**: Accepted

## Summary

The riders' horse is now the horse from Quaternius's **LowPoly Animated Animals** pack, called "Farm
Animals Animated" in its download (CC0, [quaternius.itch.io/lowpoly-animated-animals](https://quaternius.itch.io/lowpoly-animated-animals)).
It replaces the poly.pizza "Horse" from spec 0005, as the user asked. The restyle and motion of spec 0006
carry over: the chibi build, smooth shading, coat with points, generated saddle and blanket, paced gaits,
the rider following the saddle, and the thrown rider. They are retuned for this model. This is
presentation only. Decided in an unattended (`--auto`) run: every decision is **Assumed**.

## Requirements

- **AC-1**: `public/models/quaternius/Horse.glb` is the pack's horse, converted to glTF, with its licence
  and the changes listed in `LICENSE-horse.txt`.
- **AC-2**: Scout, Knight and Knight Brother ride it with their own coat and blanket colours. Everything
  spec 0006 does still holds on the new model.
- **AC-3**: The horse's clips can't move a rider's bones (no shared node names).
- **AC-4**: `npm run check` and `npm run build` pass, and the frame cost is measured.

## Decision

**Assumed**:

- **Conversion.** The pack ships FBX, OBJ and Blend only. The FBX was converted in the browser with
  three.js's own FBXLoader and GLTFExporter, so no new tool or dependency was added. The conversion also:
  - regrouped the mesh from dozens of alternating material groups into one part per material (`Main`
    coat, `Hair` for mane, tail, eyes and hooves);
  - dropped the all-white vertex colours;
  - renamed the clips without the `Armature|` prefix and kept Idle, Walk, Run and Death (WalkSlow and Jump
    are unused);
  - removed the constant position and scale tracks;
  - renamed its `root` and `Armature` nodes, because the KayKit rigs use those names too and one mixer
    drives both skeletons.
- **The model has no hit reactions or idle variants.** These clips are now optional (`null` in
  `HORSE_CLIPS`). The horse then keeps to one long idle, started at a per-unit point, and shies only with
  the whole unit's flinch.
- **Sizes are relative to the model's height**, so the reshape and tack hold in any units. This model is
  about 144 times larger than the last one. The tack sizes were drawn against the old horse and scale with
  `h / 0.048`.
- **Shape.**
  - Bone scales: head 1.2 (its head is already large), neck 0.9.
  - Thickening around the bones: legs 1.3 to 1.5, feet 1.4, torso 1.1, neck 1.25.
  - The saddle sits 28% of the way from Torso to Shoulders.
  - Build and size are unchanged from spec 0006.
- **Colours.** The pack's coat reads orange under the game's light, so the Scout's bay is set to
  `#6b3a24`. The mane part also holds the nostrils and hooves, which stay dark whatever the mane's colour.
  The forelock at the poll takes the mane's colour.
- **Paces**, measured from the new clips: the walk is slow, 0.13 horse lengths a second, and the run is
  1.29. It canters from 0.6 cells a second and walks again below 0.5. A cycle may run between 0.6x and
  3.6x speed walking and between 0.28x and 1.8x running, so one gait or the other keeps pace at every
  speed. Turning on the spot walks, capped at 0.4.
- **Gait changes in step.** The front-left hoof touches down at 45% of the walk and 52% of the run
  (`HORSE_STRIDE`), and a gait change keeps that point lined up.

## Build plan

1. [x] Download, licence check, conversion, satisfies **AC-1**, **AC-3**
2. [x] Rig names, relative sizes, optional clips, colours, paces, satisfies **AC-2**
3. [x] Tests, lab and battle checks, frame cost, docs, satisfies **AC-4**

## Results

- Frame cost, same battle with three riders at 4x CPU throttle, three alternating pairs. Median 31.0 ms on
  foot and 31.9 ms mounted, about 3%. Single runs swing by up to about ±4 ms. The model is lighter than
  the last one (2,070 vertices before welding, 293 KB).

## Consequences

- `MountRig` takes the model's clip names (`HorseClipNames`), so a model with hit reactions or idle
  variants gets them back by naming them.
- Spec 0006's second candidate (the Amir pack) is no longer needed.
