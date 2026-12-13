# 0029 · The Onmyōji line (Eastern Empire)

**Status**: Built 2026-11-30, still to ratify (written in an unattended run; decisions marked Assumed are yours to confirm)
**Date**: 2026-11-30
**Authorized by**: raz-modex, in chat ("add another mage to the Eastern Empire"; approved the three
character sheets drafted with the character builder skill)

## Character sheets

1. **Ofuda Scribe**: a young temple scribe in white and red robes, a fan of paper talismans. Unique,
   1 star, range 5, farthest enemy in reach, normal turn, dps, low defense and high attack. Passive:
   every third attack bursts a talisman. Active: a fire talisman burns its target and the enemy
   nearest it. Upgrades to Onmyōji.
2. **Onmyōji**: a court sorcerer in a tall black eboshi, white and indigo robes. Unique, 2 stars,
   range 5, same priority, fast turn, dps and disabler. Passive: a burning enemy's fire jumps to the
   nearest enemy when it falls. Active: Fox Fire burns and briefly stuns three random enemies.
   Upgrades to Grand Onmyōji.
3. **Grand Onmyōji**: an elder with a long white beard, a gold eboshi and black robes. Unique,
   3 stars, range 5, same priority, fast turn, dps and summoner. Passive: summons a paper fox spirit
   at battle start. Active: Five-Point Seal deals heavy magic damage and stuns a 3 by 3 area. Line ends.

## Assumption built on

- **Unique price**: cost 3 (9 gold), evolved worth 6 and 16, between the rare and legendary lines.
- **Fire jump**: a dot flag `spreads`. When its bearer dies, the dot moves to the bearer's nearest
  living ally at its full length, from the same source, and keeps spreading. Only the Onmyōji's
  Fox Fire carries it (`spreadingFire`); the passive describes it.
- **Numbers**: talisman burst 90 magic; fire talisman 160 magic plus 50 per second burn for 3s;
  Fox Fire 80 per second for 4s and a 0.75s stun; seal 420 magic and a 1.5s stun; fox spirit
  900 health, 90 attack damage, melee, no cast.
- **Offers**: `rarityOdds` unchanged. Uniques were weighted but had no character; the Scribe is now
  every unique roll.
- **Looks**: KayKit Mage with wand and book (`Throw` as the third attack); `bandana` and `eboshi`
  headwear; a new `indigo` sprite ramp. The fox is a Rogue with two knives, a snout and pointed ears.

## Code area

`src/content/characters/empire/{ofuda_scribe,onmyoji,grand_onmyoji,shikigami_fox}.ts`,
`src/content/elements.ts`, `src/core/effects/types.ts`, `src/core/battle/simulate.ts`,
`src/art/sprites/`, `tests/onmyoji.test.ts`.

## Requirements

- AC-1: Ofuda Scribe bursts a talisman every third attack; its cast burns its target and the enemy
  nearest it.
- AC-2: Onmyōji's Fox Fire burns and stuns three different enemies; its burn jumps when a burning
  enemy falls, and a plain burn does not.
- AC-3: Grand Onmyōji summons one paper fox at battle start; its seal stuns every enemy around its target.
- AC-4: the line can be offered in a run; `npm run check` is green.

## Ratify

Recorded by /develop through the character builder skill, not deliberated. Run
`/architect onmyoji line` to ratify it.
