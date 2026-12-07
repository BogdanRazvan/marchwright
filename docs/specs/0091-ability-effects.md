# 0091. Ability effects: one sign per ability, ink on paper, team frame, real props

**Date**: 2026-12-07
**Status**: Accepted

## Summary

Abilities all looked alike: every cast opened with the same turning rune circle, the colour came from
the faction (every Barrow ability purple, every Northmen one blue), and many deliveries were a glowing
orb whatever the ability was (Death Grip, Hurled Axe, Plague Flask). From the design page you picked
four directions to build together: **A** one shape and colour per ability, **D** ink on paper, **F**
the team colour frame, **H** real props with glow only at impact.

## What it does

- **A. A sign per ability** (`SIGNS` and `signOf` in `src/art/spellLook.ts`). Each ability family
  has its own colour, prop and ink mark; an evolution shares its line's sign (`hurled_axes_storm`
  takes `hurled_axe`'s). The ability's colour replaces the school's as `glow`, so the name label over
  the caster and the spell tag in the unit info show the same colour. The shared rune circle under
  every caster is gone.
- **F. Team frame** (`playCast` in `src/render3d/castFx.ts`). Every cast draws a thin ring under the
  caster in its team's colour (blue yours, red the enemy's), with a thinner ring of the ability's
  colour inside it, an ink line from the caster to one or two targets, and a team ring under each
  target. Chains and ropes stand in for the ink line.
- **D. Ink marks** (`src/render3d/inkMarks.ts`, `SpellFx.ink`). Twelve brush marks in black ink with
  the ability's colour: dashes (a rain of arrows or bones), hanko (the red seal), bloom (watercolour,
  for heals), ensō (guards and stances), slash, splat, frost, rune, crack, wave, line and sun. Each is
  painted with an order map, so the mark writes itself on like a brush, holds and fades. A seal is
  pressed down. Marks render with the effects, not the scene, so the outline pass never picks them up.
- **H. Real props** (`fx3d.ts`). New pixel art props drawn at twice the art scale: a hurled axe, a
  plague flask, a herb poultice, a grave hook, a bone, a rune stone and a feather, beside the existing
  arrows, quarrels, harpoons, talismans and shuriken. Axes, bones and flasks tumble; the hook points
  along its flight. Glow is kept for impacts, holy pillars and fire.
- Bespoke casts:
  - Arrow Rain: real arrows fall in a quick shower, the dashes are written where they land.
  - Death Grip: the hook flies out on an iron chain that pays out and holds the target while it is
    pulled. Harpoons do the same with a rope.
  - Medicine and Holy Medicine: a herb poultice is tossed to the healed ally, a watercolour bloom opens
    under them.
  - Five-Point Seal: five talismans fly to the corners of a star around the target, ink joins them,
    then the red seal is stamped in the middle.
  - Plague Flask: the flask is lobbed, then the splash and the cloud.
  - Soul Rend, Shove, Oshidashi, Yari Drive: the wave or line runs from the caster to the target.
  - Devour: cuts on the target and a slash under it, no orb.
  - Heavy Blow, Hew, Chill Touch: cuts and their mark; only Judgement keeps a pillar of light.
  - Bulwark and other guards: a fainter dome over an ensō.

## Assumed

- Colours avoid the exact team blue and red; Five-Point Seal's red stamp is close to the enemy red,
  but its square stamp keeps it apart from the team rings.
- Abilities that are never cast (units with no mana) get no sign and keep the school look.
- Machines' own shots (Great Stone) keep their siege look and get the frame only.

## Tests

- `tests/spellLook.test.ts`: every cast ability has a sign; signs are shared only inside a line; no
  two families of one faction share a look; the four picked abilities show their props and marks.
- `tests/inkMarks.test.ts`: every mark paints ink and its colour, with a write order from 0 to 1, the
  same way every time.
