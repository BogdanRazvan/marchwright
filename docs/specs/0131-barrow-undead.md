# 0131: The Barrow Host drawn as the dead

Status: built (2026-12-22). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 30 Barrow units used the living factions' body: thick arms, trousers, boots and a small skull. A
shade was a man in blue clothes. The kit had no scythe, sickle, bone body or ghost body.

## Change

`src/art/sprites/kit/undead.ts` draws the Barrow Host from joints (hips, lean, hands, feet, weapon angle)
on the same frame size, ground line and timings as the humanoid kit. Three bodies:

- `skeleton`: thin limbs with knuckles, spine and pelvis; falls into a heap of bones.
- `ghost`: a torn shroud with no legs, afloat over small wisps; comes apart when it dies.
- `rot`: a hunched corpse with its ribs torn open; `bulk` 0 to 3 grows it per star.

`kit/ink.ts` is the letter canvas (limbs, cloth, stamps), `kit/undeadHeads.ts` the faces and headgear, and
`curvedPart` in `kit/weapons.ts` the scythe, great scythe, sickle and skull staff, clean at any angle.
The bone bow is the kit's bow in bone. A unit's frames are drawn the first time it is shown.

| Line                                        | Body                            | Weapon                         |
| ------------------------------------------- | ------------------------------- | ------------------------------ |
| Shambler, Ghoul, Ghast                      | rot, bigger each star           | claws                          |
| Barrow Wight, Grave Wight, Wight Lord       | skeleton                        | sickle, then paired sickles    |
| Shade, Banshee, Keening Queen               | ghost                           | sickle, scythe, great scythe   |
| Bone Archer, Deadeye, Wraith Archer         | skeleton, then ghost            | bone bow (the Deadeye's wood)  |
| Fallen, Death, Dread Knight                 | skeleton in plate               | greatsword, scythe, greatsword |
| Gravedigger, Bone Collector, Ossuary Keeper | skeleton                        | shovel, sickle, scythe         |
| Bone Priest, Bishop, Pontiff                | robed skeleton                  | skull staff                    |
| Necromancer, Lich, Archlich                 | robed skeleton, Archlich floats | skull staff                    |
| Plague Bearer, Pestilent, Plague Lord       | rot                             | censer                         |
| Risen Minion, Guard, Archer                 | old grey skeleton               | sickle, spear and shield, bow  |

### Each its own body (2026-12-22, after the user's review)

The Bone Archer and the Gravedigger were one skeleton with two weapons. A Barrow unit now differs from every other
with its weapon left out (`tests/undead.test.ts`, at least 33% of the body). `stoop` and `tall` give a stance, and
new wear gives the silhouette:

| Unit          | Now                                                   |
| ------------- | ----------------------------------------------------- |
| Bone Archer   | tall, feathered cap, open leather jerkin              |
| Gravedigger   | bent under a coffin, undertaker's tall hat, lantern   |
| Barrow Wight  | fur pelt and a long beard under the helm              |
| Grave Wight   | stag's antlers, grey pelt, bones at the belt, cape    |
| Plague Bearer | plague doctor's beak and a wide hat                   |
| Pestilent     | the beak under a coif, a long torn robe               |
| Risen Minion  | short and bent, the arrows that killed it still in it |
| Risen Guard   | iron hat, half a boiled leather plate                 |
| Risen Archer  | wrapped head, green jerkin                            |
| Wraith Archer | a stone grey shroud, no longer the Shade's green      |

The side's colour is always one cloth: `team` picks the sash, cape, hood or robe. The new `spectre` ramp
(ghost light and soul fire) is the Host's alone.

## Not changed

The hidden 3D models behind the sprites (`looks.body`, `looks.props`, `looks.figure`) keep their old
weapons; the battle and the board show only the sprites.

## Checks

`tests/undead.test.ts`, plus the sprite, faction look and silhouette tests.
