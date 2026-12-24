# 0152: The Moonbound drawn with their own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 18 Moonbound were the shared `humanoid()` body in slate, told apart by hats and weapons. Their wolves (spec 0120) were the same
body with a wolf's head, and the faction's silhouette piece, a wolf pelt hood, read as an odd crown on both.

## Change

`src/art/sprites/kit/moonfolk.ts` draws the people from joints (`kit/joints.ts`), as specs 0131 and 0139 to 0151 did for other
factions. Faces and hair are in `kit/moonHeads.ts`, 15 weapons in `kit/moonArms.ts`. `kit/werewolf.ts` draws what they turn into.
One idea runs through the faction: **the moon fills and the wolf comes through**. A first star is a person under a crescent; a
second has a wolf's ears and one clawed arm; a third stands under a full moon, furred, with a tail.

| Line                                            | Body   | As a person                                       | As a wolf                                    |
| ----------------------------------------------- | ------ | ------------------------------------------------- | -------------------------------------------- |
| Cursed Hunter, Silverbolt, Moonhunter           | hunter | a long coat, a hood, a bow                        | lean, the hood in rags round its neck        |
| Farmhand, Ripper, Bloodmoon Beast               | farm   | dungarees, a straw hat, a hayfork that gets worse | still in the dungarees and the hat           |
| Pack Runner, Pack Stalker, Packlord             | runner | barefoot and bent forward, one knife, then two    | low to the ground, a streaming scarf         |
| Moon Priestess, Howling Seer, Voice of the Moon | seer   | a gown, a staff whose moon fills                  | white, a ruff, silver on the brow, a stole   |
| Hulking Brute, Ironhide, Moon Colossus          | brute  | bare chested, broken chains; the third is stone   | the heaviest, in irons; the third is a giant |
| Alpha, Elder Alpha, Wolf King                   | alpha  | a greatcloak, a sword, a great axe, a crown       | a black or white mane, a necklace of teeth   |

- The wolves stand upright on a wolf's hind legs, with a deep chest, hackles, a tail and long clawed arms. They grow with the stars.
- The faction's silhouette piece (spec 0130) is now a crescent moon behind the shoulder, in both forms.
- Library cards show the people whole, like the wolf beside them (`src/ui/spriteStage.ts`).

## Not changed

Every other faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/moonboundBodies.test.ts`: each line has its body and its wolf, no two people share a body with the weapon left out (33%,
`tests/spriteBodies.ts`), third stars and their wolves are drawn larger than the first, a wolf is bigger than the person it was, both
forms show their side's cloth. Plus `tests/moonbound.test.ts` (the wolves' animations) and the sprite, faction look and silhouette
tests.
