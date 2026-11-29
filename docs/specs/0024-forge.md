# 0024. The forge: a character engine built from scratch (pilot)

**Date**: 2026-11-29
**Status**: Pilot, awaiting your verdict (built in an unattended `--auto` run; decisions marked Assumed)

## Summary

You saw the sculpted Genin (spec 0023) in battle and called it really bad, and asked for an engine
built entirely by us that renders good models. The forge is that engine: its own modelling, mesher,
painting, skeleton, skinning and animation. Three.js only draws the result. The pilot is the same
three units: Marshal, Archmage and Genin.

## How it works

- **Modelling** (`src/forge/sdf.ts`, `src/forge/model.ts`): every figure is clay made of signed
  distance shapes (ellipsoids, tapered limbs, frustums, rounded boxes, rings) joined with smooth
  unions, cut with smooth subtractions (eye sockets, gaunt cheeks, a helmet's eye slit) and
  intersected (hoods, hairlines, beards, breastplates). Forms melt into one continuous surface:
  torso into limbs, jaw into skull, nose into face.
- **Meshing** (`src/forge/mesher.ts`): our own surface nets. The field is sampled on a grid (each
  part only near itself), one vertex per crossed cell, a quad per crossed edge, vertices pulled onto
  the true surface, normals from the field's gradient. Groups use their own grid: body 17 mm, head
  7.8 mm, eyes 2.6 mm, gear 10.5 mm.
- **Painting** (`src/forge/bake.ts`): each vertex takes its part's colour, blended where parts meet,
  with painted details (lips, mouth, blush, scars, stubble, cloth masks, trims, shield stripes),
  ambient occlusion read from the distance field (creases, armpits, under the chin) and a soft top
  light. Metal parts go to a second, shiny material.
- **Skeleton** (`src/forge/rig.ts`): 18 bones laid out from the figure's build (legs, torso, bulk,
  hips, arms, head, hunch), resting unturned in an A pose so the clay never glues arms to ribs.
  Skin weights blend the bones of the parts near each vertex by distance.
- **Animation** (`src/forge/motion.ts`): hand-keyed poses per fighting stance (blade, heavy, pole,
  caster, archer, gunner, fist): idle with breathing, a two-stride run, three attacks, cast, hit,
  heavy hit, guard, two deaths, three dodges and a victory loop. Shields are oriented by solving
  the forearm's turn in the standing pose.
- **In the scene** (`src/render3d/forge.ts`): builds the skinned mesh, bones and clips; geometry
  is baked once per unit and shared. `createForgeModel` in `models.ts` adds the game's shading
  (rim light, hit glow, dissolve) and outlines.

## Decisions

- **Assumed**: "build everything yourself" covers the character pipeline (modelling, mesh, paint,
  rig, animation); Three.js stays the low-level renderer of the whole game.
- **Assumed**: the Quaternius skeleton and clips are no longer used by the pilot units.
- The old sculptor (`src/render3d/sculpt.ts`) is removed; spec 0023 is superseded.

## Results

- Shots: `docs/art/forge/compare.png` (forged, the previous sculptor, the Quaternius kit),
  `pilot.png`, `moves.png` (attack and run), `genin-head.png`, `battle.png`.
- Battle (seed 11, the Genin forged): 58 fps unthrottled, 52 fps with the CPU throttled 4x;
  834k triangles over two frames.
- Per unit: 40k to 60k triangles, about 0.7 to 1.2 s to bake once (cached by unit).
- Fixed while building: arms fused to the ribs (rest pose widened), hood outlines showing through a
  gap (hood now hugs the skull), a cloth mask that read as a stripe (now painted), the shield flat
  like a tray (oriented from the guard pose), the robe hem tearing on the run (less leg pull).

## Limits and next steps

- Baking takes about a second per unit type; a full rollout wants a web worker or a bake cache.
- Triangle counts are 3 to 4 times the kit's; decimation or coarser body grids if fps drops.
- Animation is keyed by hand with linear blends; easing curves would make swings snappier.
