# 0006. Horse look and motion

**Date**: 2026-11-28
**Status**: Accepted

## Summary

Spec 0005's horse looked wrong beside the chibi KayKit riders:

- **Shape:** a realistic, spindly horse (long thin legs, a small head, a long neck).
- **Colour:** flat, dark and muddy, with the legs shaded dark all the way down.
- **Tack:** none, so the rider perched on a bare back.
- **Death:** the rider rolled over with the horse, still in its sitting pose.

This spec reshapes and repaints the same model (Quaternius "Horse", CC0), dresses it in a saddle and blanket,
and reworks its motion. No new asset was added. It is presentation only. Decided in an unattended
(`--auto`) run: every decision is **Assumed**.

## Requirements

- **AC-1**: The horse matches the KayKit style:
  - a chibi build (big head, short neck, short sturdy legs and hooves, full barrel);
  - smooth shading;
  - a coat lighter along the back, with points (lower legs) in the mane's colour;
  - a saddle and a saddle blanket in the rider's colours.
- **AC-2**: Motion:
  - the legs keep pace with the travel speed (paces measured from the clips);
  - walk and gallop blend at the same point of the stride;
  - it steps round when the unit turns on the spot;
  - it shifts its weight or lowers its head now and then at rest;
  - the rider rides every stride;
  - on death the rider is thrown off backwards and lands on the ground; on a revive the rider is back in the saddle.
- **AC-3**: Frame cost stays close to spec 0005's.
- **AC-4**: `npm run check` and `npm run build` pass.

## Decision

**Assumed**:

- **No new model.** A different horse, saddle or tack asset needs approval (assets are approved one by
  one), so the unattended run reshaped the approved one. Candidates if this is still not good enough:
  - [Quaternius LowPoly Animated Animals](https://quaternius.itch.io/lowpoly-animated-animals): CC0, includes
    a horse, ships as FBX, OBJ and Blend (needs converting to glTF);
  - [Amir Low-Poly Horses Pack](https://ahmedamirdev.itch.io/amir-low-poly-horses-pack): glTF, licence to
    check.
- **Build.** The head is scaled up (1.75) and the neck shortened (0.82) through bones. The legs can't be
  shortened through bones, because the hooves are skinned to IK bones of their own. So the whole horse is
  squashed: 0.82 tall, 1.2 wide, 0.92 long. The legs, hooves, neck and barrel are thickened around their
  bones in the mesh. It is 1.33 cells long for a standard rider (1.45 before the squash).
- **The rider follows the saddle bone** each frame instead of hanging on it, so the horse can be squashed
  without squashing its rider. It follows the bone's position on the squashed body and its turn without
  the squash's shear. The seat is the top of the generated saddle.
- **Tack** is generated geometry, not an asset: a blanket, a leather seat with skirt, a pommel and a
  cantle. It is weighted to the saddle bone and built into the horse's one skinned mesh, so it adds no draw
  call. The colours are per character (`mount.cloth`, `mount.trim`):
  - Scout: bay horse, green blanket;
  - Knight: dark brown horse, steel-blue blanket;
  - Knight Brother: white horse, crimson blanket with gold trim.
- **Shading.** The coat's flat faces are welded and smooth-shaded. Its grounding shade covers only the
  hooves (the shader's grounding height is now a uniform). The coat is a little glossier (roughness 0.62).
- **Paces** were measured from the hooves' stance in each clip: walk 0.49 and gallop 1.72 horse lengths (as
  built) a second at normal speed. It gallops from 1.2 cells a second and walks again below 1.0. It sets
  off above 0.15 and stops below 0.05, so an easing turn never flickers.
- **Idles.** `Horse.glb` keeps two more clips from the original export, `Idle_2` and `Idle_Headlow`. They
  play between whole idle cycles. In battle they are seeded by the unit's id, so a replay idles alike.
- **Death.** The rider plays its whole-body death clip (not the seated one), drops to the ground with
  gravity over 0.42 s, lands 0.3 lengths behind and ends upright.

## Build plan

1. [x] Reshape, repaint and dress the horse (`src/render3d/horse.ts`), satisfies **AC-1**
2. [x] Motion (`MountRig` in `src/render3d/mount.ts`, the battle view's turning), satisfies **AC-2**
3. [x] Tests, frame cost, docs, satisfies **AC-3**, **AC-4**

## Results

- Frame cost, same battle with three riders at 4x CPU throttle, three alternating pairs: 30.9 ms on foot
  and 32.5 ms mounted on average, about 5%, or roughly 0.4 ms a frame at normal speed. Spec 0005
  measured about 2%; runs vary by about ±1 ms. A profile shows no horse code on top. The cost is the
  scene graph and draw work of three more skeletons (68 bones each) with their mesh and outline.

Spec 0007 swapped the model for the Quaternius LowPoly Animated Animals horse (the first candidate
above). This spec's restyle and motion carry over, retuned for that model.

## Consequences

- `Mount` gains `cloth` and `trim`. Any future mount gets the same build, tack and motion.
- The build, thickening, tack shape and paces are constants in `horse.ts`, `models.ts` and `mount.ts`, tuned
  by eye against the KayKit figures.
