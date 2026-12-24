# 0146: The Deepforge Dwarves drawn with their own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 21 dwarves were the shared `humanoid()` body made short, with a different hat, a hammer, pick, gun or wrench, and four
beards between them. The three stars of the Steam Knight were one machine at three sizes.

## Change

`src/art/sprites/kit/dwarven.ts` draws the people from joints (`kit/joints.ts`), as specs 0131 and 0139 to 0145 did for other
factions. Faces and headgear are in `kit/dwarfHeads.ts`, 18 new weapons in `kit/dwarfArms.ts`, the machines in `kit/dwarfWorks.ts`.
Every dwarf is as wide as he is tall. One idea runs through the faction: **the forge burns hotter with each star**: tools, then
brass and stove pipes, then open fire.

| Line                                            | Body       | What sets each star apart                                                                                |
| ----------------------------------------------- | ---------- | -------------------------------------------------------------------------------------------------------- |
| Anvilguard, Forgewarden, Anvil Thane            | smith      | bald, behind planks; a welder's mask and a smoking pipe; ram's horns and a furnace door for a shield     |
| Sapper, Blastminer, Master of Mines             | miner      | singed, a sack of bombs; a lamp, dynamite and a lit keg; crystal through his helm, a steam drill         |
| Thunderer, Boomgunner, Thunderlord              | gunner     | a broad hat and a blunderbuss; a great moustache and two barrels; lightning between two posts            |
| Tinkerer, Machinist, Grand Artificer            | tinker     | a workbench on his back; a third arm holding a lamp; four arms, a top hat, a staff with a cog            |
| Mountain King, High King, Worldbreaker          | king       | a gold crown and a stone hammer; a great cog turning behind him; cracked rock with a beard of fire       |
| Master Bombardier, Siegewright, Doomcannon      | bombardier | a mortar and its shot; a bicorne, powder kegs, a field gun; a furnace for a head, a dragon cast in brass |
| Steam Knight, Steam Lord, Iron Juggernaut       | walker     | a boiler with a face; iron brows and two stacks; tusks, burning stacks and red hot knuckles              |
| Steam Pilot (three)                             | pilot      | the same three men who sit in the machines                                                               |
| Clockwork Turret, Repeater Turret, Grand Turret | turret     | one barrel; two and a drum of shot; a ring of barrels and fire in its vents                              |
| Deepforge Cannon                                | cannon     | its muzzle is a roaring dwarf                                                                            |

- The faction's silhouette piece (spec 0130), the brass belt, is wider and has an anvil on its buckle.
- The three kings now cast from the hammer they raise, since their attacks fly; they used to swing it at the air.
- Library cards may cut 30% off a tall figure, which is meant for raised spears. A walker's top is its driver, so it shows whole.

## Not changed

Every other faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/dwarfBodies.test.ts`: each line has its body, no two units share one with the weapon left out (33%,
`tests/spriteBodies.ts`), a third star is drawn larger than its first, every unit shows its side's cloth. Plus the sprite, faction
look and silhouette tests.
