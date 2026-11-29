# 0020. Paper puppet characters (pilot)

**Date**: 2026-11-29
**Status**: Superseded by 0021 (you rejected the look: "these just look horrible")

## Summary

You picked the paper puppet style (design suggestions round 2, option M) and asked to keep the
characters 3D. Each character becomes a cut-out puppet: flat cardboard pieces (head, torso, arms,
legs, weapon) hung on the existing 3D skeleton, so every animation still drives it, with real depth
between the layers, real shadows and cardboard edges. A puppet stays side-on to the camera and
flips to face its target. This pilot covers five units: Marshal, Archmage, Genin, Grove Warden and
the Iron Shogun. The rest of the roster follows once you approve the look in battle.

## Requirements

- **AC-1**: The five pilot units render as puppets in battle, the library turntable and portraits; no
  KayKit body or prop of theirs is visible. Every other unit is unchanged.
- **AC-2**: Each puppet piece is a thick card: the front painted in the character's colours, the edge in
  cardboard. The pieces sit on separate layers, front pieces nearer the camera, and cast shadows.
- **AC-3**: Pieces follow their bones, so idle, run, the three attacks, cast, hits, dodges, deaths and
  the cheer all play.
- **AC-4**: In battle a puppet stays side-on to the camera and faces left or right toward where the unit
  is turned, flipping over quickly like a card when that changes. The battle's own facing (for
  knockback, bearings and turns) is untouched.
- **AC-5**: Puppets stand on the floor and are normalised to the unit's height like other figures.
- **AC-6**: `npm run check` passes; battle results don't change (`src/core` untouched).

## Decision

- Data: `looks.puppet` in the character file (`src/art/puppet.ts` types): a palette and a list of pieces,
  each a polygon in drawing space (200 × 360, feet at y 350, facing right), a colour role and the bone
  it hangs on. The five pilot drawings come from the round 2 studies.
- Build (`src/render3d/puppet.ts`): the figure's bone build (spec 0016) gives adult proportions; the
  KayKit meshes are hidden; each piece is extruded into a card, scaled so the drawing's hips meet the
  skeleton's hips, layered by drawing order and attached to its bone.
- Facing: `UnitModel.puppet` exposes `face(yaw, cameraRight, dt)`; the battle view calls it in place of
  setting the root's yaw. The library and portraits show puppets side-on.

## Build plan

1. Types and pilot data. **AC-1**
2. Puppet build in `createUnitModel`. **AC-1**, **AC-2**, **AC-3**, **AC-5**
3. Facing in battle, library and portraits. **AC-4**
4. Tests, gate, screenshots. **AC-6**

## Rollout (2026-11-29)

Approved ("roll it out"). Every unit is now a puppet. The five pilots keep their hand drawings;
the other 147 are drawn by `puppetFromLooks` (`src/art/puppetGen.ts`) from the data they already
have: the figure's build (head size, torso length, bulk, hips, hunch), head shape, face, hair, beard,
mask, headwear and garb with their colours (spec 0016), the weapons, shields and capes in `props`,
and the outfit colour. Every figure was already unique, so every puppet is too (tested).

- Riders are puppets on the 3D horse; the whole unit stays side-on.
- A puppet draws its own weapons, so the extra KayKit weapons (bows, spear) are not attached.
- Cards on the same bone merge into one vertex coloured mesh (glowing pieces apart): a battle went
  from 1,642 draw calls (two frames) on the first rollout build to 772, fewer than before puppets
  (825), and ran at 58 fps with the CPU throttled 4x.

## Follow-up

- The horse is still the 3D model; a puppet horse would match the riders.
- Jointed knees and elbows (split limbs into two cards) if the rigid limbs look stiff.
