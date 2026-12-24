# 0151: The Grand Carnival drawn with its own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 18 performers were the shared `humanoid()` body in rose. Lines differed by hats and weapons only, nobody juggled or swung, and
the Dancing Bear was the Amberwood's boar in brown, tusks and all.

## Change

`src/art/sprites/kit/carnival.ts` draws them from joints (`kit/joints.ts`), as specs 0131 and 0139 to 0150 did for other factions.
Faces and hats are in `kit/carnivalHeads.ts`, 21 props in `kit/carnivalArms.ts`, the animals in `kit/carnivalBeasts.ts`. One idea
runs through the faction: **the show grows**. A first star has its props, a second is dressed in gold, a third has the whole act.

| Line                                               | Body   | What sets each star apart                                                       |
| -------------------------------------------------- | ------ | ------------------------------------------------------------------------------- |
| Juggler, Knife Juggler, Master of Blades           | clown  | balls and one knife; knives, on a unicycle; burning knives, on a ball           |
| Strongman, Iron Strongman, Titan of the Ring       | strong | a dumbbell; a barbell; two gold globes held overhead, a cape, a champion's belt |
| Acrobat, Trapeze Artist, Flying Star               | flyer  | a hoop; a trapeze hung from balloons; two swords, on a falling star             |
| Fire Eater, Flamebreather, Inferno Showman         | fire   | one torch; two, and a crest of flame; a burning hoop behind him                 |
| Lion Tamer, Beast Tamer, Master of Beasts          | tamer  | a whip and a stool; a hoop of fire; a mane of his own, a whip of light          |
| Ringmaster, Grand Ringmaster, Master of Ceremonies | master | a cane and a top hat; a fan of cards; a stage arch with curtains and bulbs      |

- The fire eaters breathe fire when they strike.
- The Lion and the Great Lion are redrawn; the Great Lion wears a small crown. The Dancing Bear stands up, in a fez and a skirt, so
  its height is now checked as a standing unit's.
- The faction's silhouette piece (spec 0130) is still the ruff, redrawn.
- Library cards show the acts that stand on something, the fire eaters and the ringmasters whole (`WHOLE` in
  `src/ui/spriteStage.ts`).
- The old lion drawing (`units/lion.ts`) had no user left, so it is gone.
- Also fixed: the orcs' war wolves (spec 0150) left their claws on the ground when a paw lifted.

## Not changed

Apart from the three wolf riders above, every other faction's sprites are the same pixels as before, and so are the hidden 3D models
behind the sprites.

## Checks

`tests/carnivalBodies.test.ts`: each line has its body, no two performers share one with the weapon left out (33%,
`tests/spriteBodies.ts`), a third star is drawn larger than its first, every unit shows its side's cloth. Plus the sprite, faction
look and silhouette tests.
