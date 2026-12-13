# 0027 · Pixel sprites for the whole roster

**Status**: Built 2026-11-30, still to ratify (written in an unattended run; decisions marked Assumed are yours to confirm)
**Date**: 2026-11-30
**Authorized by**: raz-modex, in chat ("use the pixel art for all characters and keep only this
pixel view ... pause after the first faction for approval")

## Owed decision

Spec 0026 piloted three hand-drawn sprites and left the roster rollout open: how about 150 units
are drawn without 150 one-off drawings (shared parts, recolours by faction), how riders, robots,
skeletons and big bosses are drawn, and whether the library and portraits move to sprites too.

## Assumption built on

- **A shared humanoid kit** (`src/art/sprites/kit/`): one set of hand-drawn parts per body region
  (legs and robe skirts in five poses, torsos per build, arms with each weapon class in its poses,
  backs such as capes and quivers, death heaps), written with generic letters that each unit maps to
  its own ramps (armour, cloth, trim, leather, skin, hair). One drawing serves many units, each in
  its own colours; the animations come from one pose table, so units of a kind animate alike.
- **Every unit keeps its own head**: face, hair, beard and headgear are drawn per unit from its
  `looks.figure.head`, so no two units share a silhouette from the shoulders up.
- **Weapon classes** follow the unit's `looks.props`: one-handed (with or without shield), two-handed
  sword, bow, crossbow, staff, wand and book, book only, spear.
- **Riders** are one sprite: the rider's upper body seated on a horse drawn in the kit, its coat and
  cloth from `looks.mount`.
- **Bosses and big units** get their own larger drawing at their height (40 scene pixels per world
  unit), never a scaled up small sprite, so every pixel stays one scene pixel.
- **Robots and skeletons** get their own parts when their faction is drawn.
- **Approval gate**: the first faction (templars, which already holds the approved Marshal) is drawn
  and shown as preview sheets; the rest follows only after approval.
- **Library and portraits** move to the sprites once every unit has one, so no screen shows a 3D
  model; until then they stay as they are.

## Code area

`src/art/sprites/` (kit and one file per unit), `src/art/sprites/ramps.ts`, `tests/sprites.test.ts`,
later `src/render3d/UnitViewer.ts`, `src/render3d/unitStage.ts`, `src/ui/screens/Library.tsx`,
`src/ui/components/info.tsx`.

## Requirements

- Every unit in `src/content/characters/` has a sprite with all nine animations (spec 0026 AC-2,
  AC-3), and battle, board, library and portraits all show sprites.
- Each character reads as one body: one head, two arms, two legs (or the right count for horses,
  robots and monsters), limbs attached, gear that moves with the body, no floating pieces.
- Animations flow without jumps, feet stay on the ground line unless hopping, idle and run loop
  cleanly, death ends in a heap; units of the same kind animate alike.
- `src/core` untouched; `npm run check` green; `npm run sprites` writes a sheet per unit.

## Ratify

This decision was recorded by /develop, not deliberated. Run `/architect pixel sprite roster` to
deliberate and ratify it. Until then it stays flagged as an owed decision; it does not block marking
the feature `done`.
