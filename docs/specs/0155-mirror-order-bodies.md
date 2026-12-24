# 0155: The Mirror Order drawn with its own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 18 members were the shared `humanoid()` body in blue with a thin ring over the head. Their mirrors were ordinary shields, their bow of
glass was wooden, and the Kaleidoscope's line, who are made of glass, were people with blue faces.

## Change

`src/art/sprites/kit/mirrorfolk.ts` draws them from joints (`kit/joints.ts`), as specs 0131 and 0139 to 0154 did for other factions; faces,
headgear, mirrors and crystals are in `kit/mirrorHeads.ts`, 13 weapons in `kit/mirrorArms.ts`. One idea runs through the faction:
**the glass gets in**. A first star carries a mirror, a second has silvered in places, a third is glass.

| Line                                                | Body   | What sets each star apart                                                                      |
| --------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------- |
| Glass Novice, Mirror Monk, Speculum                 | ward   | a round mirror; one as tall as he is wide; a jewelled one with a figure in it, polished armour |
| Shard Thrower, Glass Archer, Prism Archer           | shard  | a splinter to throw; a glass bow and a pane over the eyes; five colours of light for wings     |
| Lens Grinder, Lantern Lens, Sun Lens                | lens   | a bench on his back; a lamp for a hat; one great eye that burns when he strikes                |
| Silvered Sister, Mirror Saint, Looking-Glass Abbess | sister | a hand mirror; two candles and two mirrors; the frame of her own looking glass                 |
| Echo, Doppel, Perfect Copy                          | echo   | a blank mask; one half of him silver; the original standing a step behind                      |
| Kaleidoscope Child, Kaleidoscope, The Shattered One | glass  | a small glass child; a wheel of coloured panes that turns; a body in pieces                    |

- The Glass Shard (`sliver`) is a crystal with a face.
- The faction's silhouette piece (spec 0130) is still the mirror halo, now a solid looking glass with points and not a ring.
- Library cards and the board show them whole (`src/ui/spriteStage.ts`).

## Not changed

Every other faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/mirrorBodies.test.ts`: each line has its body, no two people share one with the weapon left out (33%, `tests/spriteBodies.ts`), a third
star is drawn larger than its first, and every unit shows its side's cloth. Plus the sprite, faction look and silhouette tests.
