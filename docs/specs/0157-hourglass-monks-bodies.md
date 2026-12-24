# 0157: The Hourglass Monks drawn with their own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 18 members were the shared `humanoid()` body in ochre with a small badge on the chest. The moths had no wings, the sundial keeper no
sundial, and the Child of Yesterday, the Old Man of Tomorrow and The Eternal were three grown men of the same age.

## Change

`src/art/sprites/kit/hourfolk.ts` draws them from joints (`kit/joints.ts`), as specs 0131 and 0139 to 0156 did for other factions; faces,
headgear, clock faces, hourglasses and moth wings are in `kit/hourHeads.ts`, 15 weapons in `kit/hourArms.ts`, and the bows in the body
builder. One idea runs through the faction: **time gets hold of them**. A first star carries the hour, a second wears it, a third has
stepped outside it.

| Line                                                 | Body  | What sets each star apart                                                                              |
| ---------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------ |
| Clock Knight, Pendulum Knight, Second Hand           | clock | a clock for a shield and alarm bells; a longcase clock with a pendulum to swing; a great dial behind   |
| Chronicler, Prophet, The Foreseer                    | seer  | a tonsured archer; blindfolded, scrolls flying; cross-legged in the rings of the sky, with a third eye |
| Sand Novice, Time Monk, Abbot of Hours               | sand  | hugs an hourglass; a ring of sand around him; a glass taller than he is                                |
| Moth of Hours, Dusk Moth, Last Moment                | moth  | folded wings; wide wings with clocks for eyes; golden wings, off the ground                            |
| Sundial Keeper, Noon Priest, High Noon               | dial  | a stone dial and a straw hat; a sundial for a hat; the sun behind him                                  |
| Child of Yesterday, Old Man of Tomorrow, The Eternal | age   | a boy with a pocket watch; a beard to the floor and a clock on his back; half one, half the other      |

- Yesterday's Self (`shade`) is the boy again, in blue, with no feet.
- The clocks run: hands, pendulums, rings and sand move with the idle and the run.
- The faction's silhouette piece (spec 0130) is still the hourglass, now a real one with sand in it, on the back or at the hip.
- Library cards and the board show them whole (`src/ui/spriteStage.ts`).

## Not changed

Every other faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/hourglassBodies.test.ts`: each line has its body, no two people share one with the weapon left out (33%, `tests/spriteBodies.ts`), a
third star is drawn larger than its first, and every unit shows its side's cloth. Plus the sprite, faction look and silhouette tests.
