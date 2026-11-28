# 0005. Horse, bow and spear assets

**Date**: 2026-11-28
**Status**: Accepted

## Summary

The approved assets replace three of spec 0004's stand-ins. Scout, Knight and Knight Brother ride a horse
(Quaternius "Horse", CC0). Foot Archer and Longbowmen shoot bows, and the Scout carries a spear (KayKit
Fantasy Weapons Bits, CC0, same style and palette as the characters). The mace, the lance and the robes
were not requested and stay stand-ins. This is presentation only: `src/core` and the balance are
untouched. Decided in an unattended (`--auto`) run: every decision is **Assumed**.

## Requirements

- **AC-1**: The assets ship in `public/models/` with their licence texts: `kaykit-weapons/`
  (`bow_A_withString`, `bow_B_withString`, `spear_A`, packed to GLB) and `quaternius/Horse.glb`.
- **AC-2**: A look can name extra weapons in `props` (`Bow`, `Longbow`, `Spear`, see `EXTRA_PROPS`). They
  hang on a hand bone of any body and get the unit's recolour, surfaces, rim light, outline and dissolve.
- **AC-3**: A look can set `mount`. The rider sits on the horse's back and rides its strides. Every rider
  clip keeps its upper body and holds a riding pose below the waist. The horse stands, walks or gallops
  with the unit's travel speed, shies at blows, falls with its rider and stands up on a revive. It
  shares the unit's hit glow, dissolve and outline. The battle view, the Library viewer and the roster
  cards all show it.
- **AC-4**: Scout (spear, bay horse), Knight (black horse) and Knight Brother (white horse) ride; Foot
  Archer (short bow) and Longbowmen (war bow) shoot bows; Crossbowmen keep the crossbow.
- **AC-5**: No visible slowdown: the horses' frame cost is measured.
- **AC-6**: `npm run check`, `npm run build` and `prettier --check .` pass.

## Decision

**Assumed**:

- **One horse file, recoloured.** The coat and mane are per character (`mount.coat`, `mount.mane`), so
  there is no second "White Horse" file. The model's eight flat-coloured parts are merged into one
  vertex-coloured mesh: one draw and one outline per horse instead of eight of each.
- **Size.** A horse is 1.35 cells long and its rider 0.85 of the figure on foot, so the pair reads as
  mounted and stays close to its cell. Units keep a one-cell footprint: no gameplay change.
- **Seat.** The riding pose is the rig's `Sit_Chair_Pose` with the thighs lowered and spread and the shins
  hanging, computed once per body. Rider clips drop their hip and leg tracks for it. A mounted unit's
  `run` clip is its idle: the rider sits still while the horse runs.
- **Bows** sit in the right hand (the hand the KayKit ranged clips aim with), upright. Their clips are the
  one-handed shots plus `Spellcast_Shoot` (a raised-bow shot). The idle is `Unarmed_Idle`, which lets the
  bow hang. The cast is `1H_Ranged_Aiming` for the Foot Archer's aimed shot and `Spellcast_Long` for the
  Longbowmen's arrow rain. The two-handed crossbow clips hide a bow edge-on.
- **Spear** is held like the staff (right hand, head forward), at 0.8 scale; it leaves weapon trails like
  other blades. Heights are measured before extra weapons go on, so a long spear never shrinks its bearer.
- **Horse file** is trimmed to the six clips the game plays (the export carried every clip twice): 1.1 MB
  to 390 KB.
- The Knight Brother keeps the staff for the lance (not requested); a spear would be the closer stand-in.

## Build plan

1. [x] Assets, licences, extra props and mounts in the renderer, satisfies **AC-1**, **AC-2**, **AC-3**
2. [x] Character looks, tests, docs, satisfies **AC-4**, **AC-6**
3. [x] Visual check (lab, Library, battle) and frame cost, satisfies **AC-5**

## Results

- Frame cost, same battle with three riders, 4x CPU throttle: 31.5 ms on foot, 32.2 ms mounted (before the
  merge into one mesh it was 35 to 36 ms).

Spec 0006 restyled the horse and reworked its motion. It replaces the size, seat and one-mesh
decisions above: the horse is now 1.45 cells long and squashed to a chibi build, with a generated saddle,
and the rider follows the saddle instead of hanging on it.

## Consequences

- Any character can ride (`mount`) or carry an extra weapon. New weapons from the pack (axes, hammers, a
  halberd, shields) are one `EXTRA_PROPS` entry each, plus the file.
- The horse's walk and gallop paces are tuned by eye (`WALK_PACE`, `GALLOP_PACE` in `src/render3d/mount.ts`).
