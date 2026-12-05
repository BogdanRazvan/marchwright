# 0063. Paper places: new icons, cut-paper layers, a cast shadow and a gentle float

**Date**: 2026-12-05
**Status**: Accepted

## Summary

The places on the act map get production art. Every kind of place uses an icon from one professional
family (Game-icons.net, CC BY 3.0) instead of the generated placeholder glyphs, and each place is cut paper
laid on the chart. Picked as option S of round 6 on the design page, with a stronger shadow and motion added.

## Why

The placeholder glyphs (`npm run assets`) had uneven detail and thin strokes that blurred at map size, and
the wax and drop bodies were flat fills, so the map read as clip art.

## What changes (map screen only)

- **Icons:** `src/ui/nodeIcons.ts` holds one path per kind of place, on a 512 grid, with the icon's
  game-icons.net name. The credit is in `README.md`. The map card and other screens keep the old tokens.
- **Places ahead:** one sheet of paper tinted with the kind's colour (48%), the icon in near-black ink with 18%
  of the colour (contrast 5.5:1 or more on every kind), a crisp shadow under the sheet and a soft one on the map.
- **Places you can march to, walked, and where you stand:** three stacked layers (paper, a light tint of the
  colour, the colour), each with its own crisp shadow, the icon cut out in pale paper with a dark ink outline (the pale fill alone fell to 1.6:1 on the light
  kinds), and a soft cast shadow.
  The extra layers are the cue that does not rely on colour.
- **Motion:** every place floats a little (a sheet ahead 1.5 px, a raised stack 3 px with a slight turn); in a
  stack the upper layers drift further than the base. Each place starts at its own phase. Still under
  `prefers-reduced-motion`. The cast shadow stays put, so the paper reads as lifting off the map.
- **Places you can pick:** drawn 18% larger (30% on hover or focus), lifted higher (2 to 5 px), wrapped in a soft
  golden glow that follows the paper's edge (4 px at 85%, 10 px at 50%), over a wider pool of light tinted with their colour that pulses slowly. No ring (yellow rings were rejected in spec 0062). Every other
  place ahead fades to 62%, so the picks stand out whatever their colour.
- **Legend:** bigger (40 px marks, 18 px names), each kind as its paper sheet and icon, still. The hint sits
  above it and the map keeps 230 px clear at the bottom.
- **Promise targets:** the bounty seal and the caravan cart badges at a place's top right are gone. A bounty's
  elite is circled by a red double ring, the caravan's shop by a dashed gold ring, thicker while the promise is
  yours; the place texts name the rings.
- **Hint:** “Click one of the raised paper places on floor N to march there.”

## Acceptance

- Every kind in `nodeColors` has an icon, each kind a different one (`tests/nodeIcons.test.ts`).
- Open, walked and current places are three-layer stacks; every other place is one sheet.
- With reduced motion, nothing on the map moves except as before.
