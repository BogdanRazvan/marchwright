# 0144: The Elves drawn with their own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

The 15 elves of five lines were one shared body in a green tunic with another head on it, eleven of them with the same bow at the
same angle. The Great Stag was a boar's drawing on long legs.

## Change

`src/art/sprites/kit/elven.ts` draws them from joints (`kit/joints.ts`), as specs 0131, 0139, 0140, 0142 and 0143 did for other
factions. Faces are in `kit/elfHeads.ts`, six new weapons in `kit/weapons.ts`. Each line has its own body, and one idea runs
through the faction: **the wild answers more with each star**: an elf alone, then the wild's marks, then its spirit behind them.

| Line                                      | Body   | What sets each star apart                                                                                |
| ----------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------- |
| Swiftbow, Galebow, Stormbow               | archer | a leaf in her hair; hawk's feathers and curls of wind; a fan of arrows made of storm                     |
| Stalker, Manhunter, Pale Hunter           | ranger | a green hood; a hunting bird's mask and crow feathers; white hood, a wolf's ghost at his shoulder        |
| Bladedancer, Swordsinger, Moonblade       | dancer | two slim swords; longer ones, silver chimes; the full moon behind, a crescent in each hand               |
| Thornweaver, Briarmage, Thornking         | weaver | a fern for a staff; pitcher plants and spores; two old roots with jaws of leaves, a crown of gold thorns |
| Boarcaller, Beastcaller, Lord of the Hunt | hunter | a crest like a boar's; a boar's skull and a bow of antler; antlers broad as a door                       |
| Great Stag                                | stag   | pale as birch, antlers alight and in leaf                                                                |

The faction's silhouette piece stays the pointed leaf mantle (spec 0130), redrawn to fit the new shoulders. When an elf falls, a
sapling is already growing beside the body. The pointed leaf brush that spec 0143 brought moved from the Bramble kit to `Ink`.

## Not changed

The Oakheart's line, the Oak Sapling and the three boars keep their drawings: they already had shapes of their own. Every other
faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/elfBodies.test.ts`: each line has its body, no two people share one with the weapon left out (33%,
`tests/spriteBodies.ts`), a third star is drawn larger than its first, every unit shows its side's cloth. Plus the sprite, faction
look and silhouette tests.
