# 0154: The Dragon Cult drawn with its own bodies

Status: built (2026-12-24). Presentation only; `src/core`, stats and abilities are untouched.

## Problem

All 18 cultists were the shared `humanoid()` body in red. Kobolds were people with dark faces, the Wyvern Rider had no wyvern, and the
three dragons were one long low beast with two small triangles on its back.

## Change

`src/art/sprites/kit/cultists.ts` draws the people from joints (`kit/joints.ts`), as specs 0131 and 0139 to 0152 did for other
factions; faces and headgear are in `kit/cultHeads.ts`, 16 weapons in `kit/cultArms.ts`. `kit/dragons.ts` draws every dragon, wyvern,
wing and flame, and the egg. One idea runs through the faction: **the dragon comes through**. A first star wears a costume of it, a
second has horns and scales of its own, a third has the wings.

| Line                                    | Body         | What sets each star apart                                                          |
| --------------------------------------- | ------------ | ---------------------------------------------------------------------------------- |
| Acolyte, Zealot, Dragon Priest          | votary       | a lamp on a crook; a brazier, fire at the shoulders; a dragon's skull, wings, tail |
| Scale Guard, Wyrm Guard, Dragon Knight  | scale        | a shield of scales; a shield with a face; a dragon's head, a sword with fire in it |
| Ember Monk, Flame Tongue, Dragon Breath | breath       | fists alight; horns, scaled arms, a longer breath; fire for hair and wings         |
| Kobold Digger, Chief, King              | kobold, cart | a candle and a sack; a skull and a banner; a crown, in a mine cart full of gold    |
| Hoard Keeper, Gold Warden, Treasurer    | hoard        | a sack; ledgers, a coat of coins, scales; three crowns, a chest that will not shut |
| Wyvern Rider, Sky Lancer, Wyrm Lord     | rider        | a grey wyvern; a red one in gold; a black one with fire between its scales         |

- The monks and the dragons breathe fire when they strike.
- The Dragon Whelp, Drake and Great Dragon are three sizes of one animal. The last two are far larger than before, so their heights are
  checked by their canvas (`tests/sprites.test.ts`).
- The egg sits on the hoard. Its cracks light up when it is fed, and it breaks when it dies.
- Library cards and the board show cultists whole, so horns and wings are not cut off (`src/ui/spriteStage.ts`).
- The faction's silhouette piece (spec 0130) is still a pair of dragon wings, redrawn with fingers and skin.

## Not changed

Every other faction's sprites are the same pixels as before, and so are the hidden 3D models behind the sprites.

## Checks

`tests/cultBodies.test.ts`: each line has its body, no two people share one with the weapon left out (33%, `tests/spriteBodies.ts`), a
third star is drawn larger than its first, each dragon is much larger than the last, every unit shows its side's cloth. Plus the sprite,
faction look and silhouette tests.
