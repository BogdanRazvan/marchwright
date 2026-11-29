# 0017. Ink rendering: a gothic, hand inked look for the whole battle

**Date**: 2026-11-29
**Status**: Accepted (assumed decisions below still to ratify)

## Summary

After spec 0016 every character has its own figure, but the game still reads as smooth, glossy
3D. The target is the look of Darkest Dungeon (as a style direction only, nothing copied): flat
painted colour, hard black shadow shapes, ink hatching, heavy outlines, a dark frame and an old
paper grain. This spec gets there through rendering, on the models already in the repo: an ink
shading model on the characters and the arena, brushy outlines, a darker light rig and a grim
colour grade with grain. Decisions marked **Assumed** were taken in an unattended run and wait for
your OK.

## Context

Darkest Dungeon's look comes mostly from drawing choices, not polygon detail. Light falls in two
or three flat steps. Shadows are solid, near black ink shapes. Midtones carry cross hatching.
Outlines are thick and uneven, like a brush. The palette is muted with blood red and candle
amber accents, and the frame is dark at the edges. Marchwright today shades characters with
smooth physically based light, a soft rim glow and glossy metal, under a warm ACES grade. That
reads as a clean toy diorama, whatever the figures look like.

New hand painted 2D art or a new model pack would get closest, but both need art or assets this
unattended run cannot make or license.

## Requirements

- **AC-1**: Characters (battle, library turntable, portraits) shade in flat light bands with solid
  ink shadows and hatching in the darker bands. The hatching is fixed to the figure, so it does
  not swim when a unit moves, and it fades out where its lines would be thinner than a pixel.
- **AC-2**: The arena (floor, walls and props) shades with the same ink bands and hatching, fixed
  in the world.
- **AC-3**: Outlines are heavier and vary in width like a brush stroke.
- **AC-4**: The battle frame is graded: muted colour, deep warm blacks, a heavy vignette and a fixed
  paper grain. Spell effects, damage numbers, health bars and hit glows stay readable.
- **AC-5**: Hit glow, the dissolve on death, star rim colours and the dark/gold tint for bosses still
  work. Battle results don't change (`src/core` untouched), and `npm run check` passes.
- **AC-6**: The battle frame rate with the CPU throttled 4x stays within 10% of the measurement taken
  before the change, and both numbers are recorded in `docs/PLAN.md`, with before and after shots.

## Options considered

### Option 1: Hand painted 2D characters, animated by bones
Closest to the target. It needs about 150 painted characters, which this run cannot produce.

### Option 2: A third party gothic model pack
Needs your OK on the source and the licence. It would also lose the figure kit from spec 0016.

### Option 3: Ink rendering over the current models (chosen, **Assumed**)
Shader and post processing work only: no new assets, no new dependencies, and it applies to every
unit and the arena at once.

## Decision

**Chosen option**: Option 3, ink rendering over the current models (**Assumed**).

## Feature design

- `src/render3d/ink.ts` holds the shared GLSL: the light band function, object or world space
  hatching (antialiased, faded below a pixel) and the grade pass shader.
- The character shader (`patchCharacterShader`) bands the lit colour by its light ratio over the
  albedo (so torch tints keep their hue), lays hatching in the mid and dark bands, and trims the
  rim glow to the star rim only.
- Arena materials get a lighter version of the same patch, hatched in world space.
- Outlines: thicker (`OUTLINE_WORLD`) and modulated by a noise field along the surface.
- The light rig is darker and harder (less ambient and environment light, a weaker blue rim,
  stronger torches). The grade pass replaces the colour correction and vignette passes.

**Value sourcing**: band thresholds, hatch density and the grade constants live in `INK` in
`src/render3d/ink.ts` (presentation constants, like `GRIM`).

## Build plan

1. `ink.ts` shared GLSL and constants. **AC-1**, **AC-2**, **AC-4**
2. Character shader bands and hatching, rim trim. **AC-1**, **AC-5**
3. Arena ink patch. **AC-2**
4. Brush outlines. **AC-3**
5. Light rig and grade pass. **AC-4**
6. Measure fps before and after, take lineups and battle shots, and add the PLAN.md entry. **AC-6**

## Consequences

- Every unit and the arena change look at once. Tuning lives in one constants block.
- Shader cost per pixel goes up a little; one full screen pass is swapped for another.

## Assumed decisions (to ratify)

- Rendering route (Option 3) instead of new 2D art or a model pack.
- Screen frame: heavy vignette and a fixed grain, not an animated one (no flicker).

## Follow-up

- If this still falls short, the real step is hand painted art (Option 1) or a licensed pack (Option 2).
