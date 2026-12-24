# 0147: The Sun Sultanate drawn with its own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 18 people were the shared `humanoid()` body with a turban or a veil, the camels were horses with a hump added, and the three
djinn were one drawing at three sizes.

## Change

`src/art/sprites/kit/sultan.ts` draws them from joints (`kit/joints.ts`), as specs 0131 and 0139 to 0146 did for other factions.
Faces, beards and headgear are in `kit/sultanHeads.ts`, 12 new weapons in `kit/sultanArms.ts`, the camels in `kit/dromedary.ts`, the
spirits in `kit/jinn.ts`. One idea runs through the faction: **the desert answers more with each star**: its cloth, then its gold,
then sand, sun, night and spirits themselves.

| Line                                         | Body      | What sets each star apart                                                                           |
| -------------------------------------------- | --------- | --------------------------------------------------------------------------------------------------- |
| Camel Archer, Dune Rider, Horse Lord         | rider     | a blanket and rope reins; a dark camel with bags and a rolled rug; a white one in cloth to the knee |
| Dune Runner, Dune Stalker, Sand Wraith       | runner    | a hood and one scimitar; a great wrap and two; an empty cowl on blowing sand                        |
| Sand Warden, Dune Warden, Sandstorm Lord     | warden    | bare chested, a horned moustache; gilt scales and a khopesh; a lion's mask, a storm for legs        |
| Sun Priestess, Solar Oracle, High Priestess  | priestess | a disc behind her head; a disc with rays; the noon sun and a crown                                  |
| Djinn Binder, Lamp Keeper, Master of Djinn   | binder    | bottles on a flying carpet; an arm of smoke behind him; two djinn at his back                       |
| Grand Vizier, Shadow Vizier, Vizier of Night | vizier    | a cobra staff; his shadow stands up with open eyes; it has horns and reaches round him              |
| Djinn, Lamp Djinn, Grand Djinn               | djinn     | smoke; out of a gold lamp; four arms, horns, a crown and a beard of fire                            |

- The faction's silhouette piece (spec 0130), the turquoise sash, is larger: shoulder to hip, with a knot and a hanging end.
- The Horse Lord still rides a camel, as before: horses are the Oathbound's mark (`FACTION_LOOKS`).
- Library cards show the camel riders whole; cutting 30% off the top, meant for raised spears, took their heads.

## Not changed

Every other faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/sultanBodies.test.ts`: each line has its body, no two units share one with the weapon left out (33%,
`tests/spriteBodies.ts`), a third star is drawn larger than its first, every unit shows its side's cloth. Plus the sprite, faction
look and silhouette tests.
