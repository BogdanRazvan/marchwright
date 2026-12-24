# 0145: The Elves in autumn, and their oaks redrawn

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

After specs 0143 and 0144 the Bramble Pact and the Elves had different bodies in the same colours: leaf green over brown. At
battle size colour is read before shape, so the two looked like one faction. Oakheart's line had also kept its old drawing, one
tree in three colours.

## Change

- **Colour.** The Elves' own ramp, `sylvan`, goes from green to autumn leaf, amber to russet. Their leathers go from brown to pale
  birch, and the last moss green robes go. The Bramble Pact keeps hedge green, bark and roses. The Elves' colour in the menus
  (`factionColors`) is amber too; it was a green close to the Pact's.
- **Oaks.** `src/art/sprites/kit/oaken.ts` draws them from joints. Wish ribbons in the side's colour hang from every bough.

| Unit        | What sets it apart                                                                            |
| ----------- | --------------------------------------------------------------------------------------------- |
| Oakheart    | broad and knotted, leaves blowing off its crown                                               |
| Elder Oak   | black bark, bare boughs with an owl among them, bracket fungus, a beard of lichen             |
| World Tree  | white as birch under a golden dome that hangs to its hands, lamps in it, a light in its heart |
| Oak Sapling | half as tall, all eyes and leaves                                                             |

- **Cards.** A tall figure's portrait may lose up to 30% of its top, which is meant for raised spears; a tree lost its crown. Trees
  now show whole (`cropOf` in `src/ui/spriteStage.ts`).

## Not changed

The three boars, the Bramble Pact and every other faction's sprites, and the hidden 3D models.

## Checks

`tests/elfBodies.test.ts`: no elf or oak is more than 2% green while the greener Bramble units are over 5%; each oak is a tree, taller with
each star; every one shows its side's cloth.
