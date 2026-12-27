# 0167. Crisper animations, short deaths, and a shot of its own for every ranged unit

**Date**: 2026-12-27
**Status**: Accepted (asked for by the user on 2026-12-27)

## Why

The user asked for better animations everywhere, shorter and cleaner deaths, crisper attacks, and for each ranged unit to
have its own good-looking projectile. Attacks had no sense of speed, a dead body lay about for over a second and then burned
away with glowing edges, and shots were a few shared 3D models that clashed with the pixel sprites.

## What was built

1. **Every animation redrawn on the joints** (`kit/joints.ts`): idle breathes, the run plants and lifts its feet, and the
   cast, guard, hit, dodge, victory and stunned animations each got new poses. Siege engines, planted standards, the dragon egg
   and the boars, which are not drawn from those joints, got the same treatment by hand.
2. **Attacks** (`kit/swing.ts`): a dip, a wind-up, a held coil, one tick of smear, the blow, the follow through. The smear is
   drawn from where the weapon really was in each pose, so it fits every weapon. Bows and throws snap, spells flare.
   In battle the strike itself takes 0.075 seconds and the body lunges with it.
3. **Hits**: the white flash lasts 0.1 to 0.2 seconds (it was 0.16 to 0.36) and no longer glows past the unit's outline.
4. **Deaths**: a flash, a fall of a quarter of a second, a short rest, then a quick even fade in whole pixels. The body is gone
   0.88 seconds after the blow; before, it only began to fade at 1.25 seconds and took 0.9 more. No turning, rings, stars or embers.
5. **Shots** (`src/art/shots/`, drawn by `src/render3d/shots.ts`): one pixel drawing for each of the 200 ranged units, no two
   alike, with its own flight (straight, whirling or lobbed), trail and burst. It leaves from the weapon's tip or the hand. A
   spell without a thing of its own flies as its caster's shot.

## Rules

- A unit with a range above 1 and a projectile needs an entry in `src/art/shots/<faction>.ts`. `tests/shots.test.ts` fails on a
  missing, spare or repeated one.
- Smears, falls and the point a shot leaves from come from `finish()` in `kit/swing.ts`. A kit draws no effects itself.
- Light drawn into a sprite (`SpritePart.bare`) has no outline and uses only `FX_KEYS`.

## Not included

- Battle rules and timing: hits land on the same ticks as before.
