# 0021. Artist-made humans (Quaternius CC0, free tier)

**Date**: 2026-11-29
**Status**: Accepted

## Summary

You rejected the code-drawn puppets (spec 0020) and chose real art: the CC0 Quaternius kit for
people, with KayKit kept for robots and skeletons (design suggestions round 3, "A with C"), free
tier only. People now have adult proportions, painted faces and outfits, and the library's
animations. The puppet code is removed.

## Requirements

- **AC-1**: Every unit that has a human figure renders as a Quaternius body in a Ranger or Peasant
  outfit, in battle, the library and portraits. Robots, skeleton or machine heads (`bot`, `dome`,
  `lamp`, `skull`), units with their own head and riders stay on KayKit.
- **AC-2**: Each unit's look comes from data it already has (spec 0016): sex, outfit and its pieces
  (hood, pauldrons, bracers, belts), hair, beard, skin, hair and cloth tints, a helmet or hat, and its
  KayKit weapons, shields and capes, held in the right hand, the left forearm or on the back.
- **AC-3**: Idle, run, the three attacks, cast, hits, dodge, death and the cheer play from the
  Universal Animation Library.
- **AC-4**: `npm run check` passes; `src/core` is untouched; the battle holds 60 fps.

## Decision

- Assets: `public/models/quaternius-humans/` (16 MB): two bodies, two outfits for each, eight hair
  and brow meshes, the free animation set and base colour textures only (1024 JPG). CC0; licence
  file kept.
- `src/art/human.ts` (pure): `humanFromLooks` and `humanClipFor`.
- `src/render3d/humans.ts`: clones the outfit as the rig, binds the body's head, eyes, brows,
  hair and beard to it, tints, renames the library clips to our clip names, and hangs KayKit gear
  in the idle pose.
- Human materials skip the ink hatching (spec 0017), which muddied painted textures; outlines are
  thinner (weight 0.3) so faces stay readable.

## Limits (free tier)

- Two bodies and two outfits, so silhouettes vary by gear, hair, hood and colour more than by cut.
- 43 free animations: ranged units shoot with `Pistol_Shoot`, the second and third melee attacks
  are punches.

## Lighting (2026-11-29)

The kit's textures are painted dark (cloth averages about 60 of 255) and the arena light was dim,
so figures read black. Tints and glow only multiply a dark texture, so the fix lifts the texture
itself: a gamma below 1 in the shader (`mwLift`: cloth 0.5, skin 0.75, hair 0.8; `LIFT` in
`humans.ts`), plus a faint self glow (0.2). On your report that everything was too dark, the arena
is brighter too: exposure 0.88 to 1.05, hemisphere light 0.32 to 0.6, environment 0.12 to 0.25
(`BattleView3D.ts`).

## Results

- Battle (seed 424242, first fight): 885 draw calls over two frames, 60 fps unthrottled, 47 fps
  with the CPU throttled 4x (the puppets ran at 58 fps throttled).
- Shots: `docs/art/humans/`.

## Follow-up

- The paid Quaternius tiers (more bodies, 12 outfits, 120+ animations) would lift variety; your call.
