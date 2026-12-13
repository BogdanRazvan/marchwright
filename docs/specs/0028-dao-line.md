# 0028 · The Dao line (Eastern Empire)

**Status**: Built 2026-11-30, still to ratify (written in an unattended run; decisions marked Assumed are yours to confirm)
**Date**: 2026-11-30
**Authorized by**: raz-modex, in chat (character sheet for Dao Initiate, Daoist and Dao Master;
answers: power means most stars, rare late legendary offers, one element roll per fight)

## Owed decision

The character sheet set looks, rarity, range, turn speed, styles and abilities, but left open how
"most powerful" is measured, how a curse makes an attack miss, how "poisoned, frozen or burning,
randomly" is rolled, whether a legendary can be offered at all (its offer odds were 0), and every
number (stats, durations, chances).

## Assumption built on

- **Most powerful = most stars**, a random one among ties: a new target pick `mostStars`.
- **Miss**: a new stat `missChance` (0..1). A missed basic attack deals nothing and fires no on hit
  effects; it fires a new trigger `onMiss` on the attacker. The Dao Master's curse is a debuff with
  60% `missChance` and an `onMiss` root on the cursed unit.
- **One element per fight**: a step flag `pickOne` applies one of the step's effects, rolled once
  for all targets. The Dao Master's passive rolls poison, frost or fire for the whole enemy team.
- **Legendary price**: rarity follows price, so the Dao Initiate costs 4 (12 gold). Evolved worth:
  Daoist 8, Dao Master 20. Stats sit near units of the same worth, on the low side for defence.
- **Legendary offers**: 1% from floor 8, rising to 3% in act 2, taken from the common weight.
- **Turn speed**: the empire's own scale, slow 336 and very fast 768 degrees per second.
- **Bless**: the Dao Initiate blesses the ally with the most stars (not itself): +30% attack damage
  and +30 ability power for 5s; the slow is −35% attack speed for 4s on its target.
- **Sprites**: the kit's robe build with a staff and the spell style, a new `jade` ramp, one head
  each (bun, gold circlet over a topknot and goatee, white hair and long beard under a gold crown).

## Code area

`src/content/characters/empire/{dao_initiate,daoist,dao_master}.ts`, `src/art/sprites/units/`,
`src/core/effects/types.ts`, `src/core/battle/simulate.ts`, `src/core/stats.ts`, `src/content/config.ts`,
`src/render3d/BattleView3D.ts` (the "miss" text).

## Requirements

- AC-1: Dao Initiate (legendary, 1 star, range 6, slow turn, support and disabler) stuns the enemy
  with the most stars at battle start; its cast slows its target's attacks and blesses an ally.
- AC-2: Daoist (2 star, very fast turn, dps and disabler) may entangle on each attack; its cast
  poisons every enemy in a 3 by 3 area around its target.
- AC-3: Dao Master (3 star, very fast turn, support and disabler, line ends) starts every enemy
  poisoned, frozen or burning (one roll per fight); its curse makes attacks miss and entangles on a miss.
- AC-4: the line can be offered in a run; `npm run check` is green.

## Ratify

This decision was recorded by /develop, not deliberated. Run `/architect dao line` to deliberate
and ratify it. Until then it stays flagged as an owed decision; it does not block marking the
feature `done`.
