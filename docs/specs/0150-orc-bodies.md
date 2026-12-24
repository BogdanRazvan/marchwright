# 0150: The Orc Warbands drawn with their own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 18 orcs were the shared `humanoid()` body in green. Lines differed by weapon and headwear, and the war wolf was a horse with a
wolf's head.

## Change

`src/art/sprites/kit/orcish.ts` draws them from joints (`kit/joints.ts`), as specs 0131 and 0139 to 0149 did for other factions.
Faces and headwear are in `kit/orcHeads.ts`, 17 weapons in `kit/orcArms.ts`, the wolf in `kit/warwolf.ts`. One idea runs through
the faction: **trophies, then blood**. A first star has little, a second wears what it killed, and by a third the blood burns.

| Line                                     | Body   | What sets each star apart                                                                                        |
| ---------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------- |
| Grunt, Ravager, Bloodaxe                 | reaver | two choppers; saw teeth, a red crest and ribs for a breastplate; horns, burning edges, blood whirling round him  |
| Spear Chucker, Skull Hurler, Bonebreaker | hurler | spare spears on his back; a hide jerkin, skulls on the shafts; a beast's skull for a helmet, a spine for a spear |
| Wolf Rider, Pack Rider, Wolf Lord        | rider  | a grey wolf; a brown one in a spiked mask; a black one with a burning mane and tail                              |
| Blood Shaman, Skull Seer, Spirit Caller  | shaman | a skull rod and a bowl; a bird's skull and feathers; antlers, and the dead she calls about her                   |
| Pit Brute, Gorebelly, Mountainhide       | gut    | a spiked club; a mouth painted on the stomach, a cleaver; rock and moss grown over him, a boulder                |
| Chieftain, Warlord, Bloodking            | boss   | a banner and a shield; two banners, a horned helmet, a great axe; a burning crown, a larger frame                |

- The Blood Totem and the Skull Totem are carved posts under a horned skull; the second has two bowls of fire.
- The faction's silhouette piece (spec 0130) is now a horned skull on the shoulder, in place of the bone pauldron.
- The code for things planted in the ground, which the Legion's standards also use, is `plantedAnims()` in `kit/joints.ts`.
- The old wolf mount (`kit/wolf.ts`, and `mount.wolf` in `humanoid()`) had no user left, so it is gone.

## Not changed

Every other faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/orcBodies.test.ts`: each line has its body, no two units share one with the weapon left out (33%,
`tests/spriteBodies.ts`), a third star is drawn larger than its first, every unit shows its side's cloth. Plus the sprite, faction
look and silhouette tests.
