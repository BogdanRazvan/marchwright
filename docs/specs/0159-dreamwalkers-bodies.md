# 0159: The Dreamwalkers drawn with their own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 18 members and the dream sheep were the shared `humanoid()` body in mauve. The sheep stood on two legs, the Mare Queen was no mare, and
the Golden Fleece was a man in yellow.

## Change

`src/art/sprites/kit/dreamfolk.ts` draws them from joints (`kit/joints.ts`), as specs 0131 and 0139 to 0158 did for other factions; faces,
hair, wool, horns, pillows, patchwork and eyed wings are in `kit/dreamHeads.ts`, 13 weapons in `kit/dreamArms.ts`, and the bows in the body
builder. One idea runs through the faction: **the dream gets deeper**. A first star is somebody up past bedtime, a second is half asleep,
a third is the dream.

| Line                                         | Body    | What sets each star apart                                                                                            |
| -------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------- |
| Sleeper, Lucid, Oneiromancer                 | drowser | asleep on her feet with a pillow; one eye open, on a cushion on a cloud; in a bed that walks                         |
| Dream Knight, Somnambulist, Waking Lord      | waker   | quilted armour over pyjamas and a moon shield; arms out, sleepwalking, with a morning star; a cock's tail and a bell |
| Nightmare, Night Hag, Mare Queen             | mare    | wild hair and nothing under the skirt; four more arms of shadow; half woman, half black mare                         |
| Counting Sheep, Ram of Dreams, Golden Fleece | flock   | a boy with a lamb under his arm; a man grown into his fleece, with horns; asleep on a golden ram                     |
| Sandman, Dustman, The Sandman                | dune    | a leaking sack of sand; a dustbin and a shovel; a giant of sand with castles on his shoulders                        |
| Insomniac, Watcher, The Unsleeping           | vigil   | pyjamas, a blanket and a bent bedslat; eyes in his cloak and an owl; an owl's face and an eye in every feather       |

- The dream sheep (`woolly`) is a sheep now, on four legs.
- Nobody lies dead: a fallen Dreamwalker is asleep on a pillow under a patchwork quilt.
- The faction's silhouette piece (spec 0130) is still the nightcap, redrawn with a gold moon at the end, and everybody wears it.
- Library cards and the board show them whole (`src/ui/spriteStage.ts`).

## Not changed

Every other faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/dreamBodies.test.ts`: each line has its body, no two share one with the weapon left out (33%, `tests/spriteBodies.ts`), a third star
is drawn larger than its first, and every unit wears the nightcap and shows its side's cloth. Plus the sprite, faction look and
silhouette tests.
