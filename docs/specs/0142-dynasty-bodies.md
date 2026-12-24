# 0142: The Eastern Dynasty drawn with its own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 22 units wore the shared living body: one small torso, one belt, another hat. A Genin and the smoke copy of him were the
same drawing, the three wrestlers differed by a belt, and the paper fox walked on two legs.

## Change

`src/art/sprites/kit/dynasty.ts` draws them from joints (`kit/joints.ts`), as specs 0131, 0139 and 0140 did for other factions.
Heads are in `kit/dynastyHeads.ts`, the new weapons in `kit/weapons.ts`. Six bodies: `shinobi`, `samurai`, `robe`, `monk`,
`wrestler`, `fox`. One idea runs through the faction: **the spirit grows with each star.** The first is plain, the second corded and
gilded, the third has a spirit or a great sign behind it.

| Line                                    | Body               | What sets each star apart                                                                       |
| --------------------------------------- | ------------------ | ----------------------------------------------------------------------------------------------- |
| Genin, Chūnin, Jōnin                    | shinobi            | cowl and scarf; long topknot, two kunai; a horned demon's mask, a star as wide as his back      |
| Ashigaru, Gokenin, Daimyo               | samurai            | a wide lacquered hat and a banner; winged helm, naginata; a gold crescent, cross bladed spear   |
| Samanera, Bhikkhu, Thera Monk           | robe, monk         | straw hat on his back; bare chest, two knives; a third eye, a ring of great beads, a moon spade |
| Dao Initiate, Daoist, Dao Master        | robe               | a gourd on a bough; lotus crown and whisk; the two halves of the world, a dragon staff          |
| Ofuda Scribe, Onmyōji, Grand Onmyōji    | robe               | a chest of scrolls, a great brush; tall cap and foxfire; a five pointed seal, a war fan         |
| Rikishi, Sekiwake, Yokozuna             | wrestler           | a plain belt; an embroidered apron; the white rope and a dragon of light                        |
| Summoned Genin, Stone Statue, Paper Fox | shinobi, monk, fox | a hood on smoke; cracked mossy stone; folded paper on four legs, three tails                    |
| The Iron Shogun (boss)                  | samurai            | twice the size: horns, fire behind a full mask, a great blade                                   |

The faction's silhouette piece stays the wide red obi (spec 0130), now tied in a bow at the waist. The side's colour is one large
cloth on every unit; the Genin had none before.

A tall sprite's health bar now stays above its top (`layoutOverlay` in `BattleView3D.ts`). It was placed by height above the
ground, which the tilted camera shortens, so the Iron Shogun's bar crossed his horns.

## Not changed

Every other faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/dynastyBodies.test.ts`: every unit has one of the six bodies, no two share one with the weapon left out (33%,
`tests/spriteBodies.ts`), a third star is drawn larger than its first, every unit shows its side's cloth. Plus the sprite, faction
look and silhouette tests; the size test allows the Iron Shogun's horns.
