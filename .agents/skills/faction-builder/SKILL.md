---
name: faction-builder
description: Design, add or rebalance a faction (or class) trait in Marchwright. Use when asked to create factions, change trait thresholds, or make factions play differently.
---

# Faction builder

A faction is a `TraitDef` in `src/content/traits.ts`. It counts distinct unit IDs on the board.
Each threshold is `match: 'atLeast'` (default) or `'exactly'`; the highest threshold met applies.
Counts must be 1..(teamSize.max + extraSlotPrices.length), currently 11.

Classes (spec 0030) are traits too (`kind: 'class'`, 2 / 4). Each unit counts toward its faction and
its class. Default to `appliesTo: 'allAllies'`; at 4 a trait may add `memberStats`/`memberTriggers`
(more for its own units). Members-only bonuses are for deep traits with about 6+ lines. `npm run
factions` measures classes with the same bands.

## 1. Pick a shape no other faction uses

Factions must feel different, so the activation shape comes first:

- solo: exactly 1
- pact: exactly N (one tier)
- parity: exactly 2, 4, 6, 8, 10 (even counts only)
- deep: two atLeast tiers far apart (e.g. 4+, 9+)
- ladder: atLeast 2/4/6 (classes use 2/4; avoid for factions)
  Write a one-line `blurb` (the fantasy, not the rule; the UI shows the rule itself).

## 2. Pick an identity the effect system can express

Use `src/core/effects/types.ts` (stats, triggers like onAttackHit, onDeath, onInterval,
onLowHealth). No two factions should buff the same stat as their main bonus.
`members` buffs only that faction's units; `allAllies` buffs the whole board.
Higher tiers must never be numerically weaker than lower ones.

## 3. Budget it with numbers, not feel

Run `npm run factions` (or `-- --trait <id>`). It reports each tier as team power: the +X%
health and damage on the whole team that wins as often. Power per committed slot must sit in
its band (defined in `budgetBand` in `src/tools/factions.ts`):

| shape            | per slot |
| ---------------- | -------- |
| at least         | 3-5.5%   |
| exact            | 4-7%     |
| deep (7+ units)  | 6-10%    |
| solo (exactly 1) | 8-14%    |

The more a rule constrains the player, the more each committed slot must pay. Tune numbers until
every tier says `ok`. If you change a band, change it in `budgetBand` and here together.

## 4. Check what else moves

- Death or damage triggers can chain between units: add a battle test for the trait's
  triggers (see `tests/items.test.ts` "trait bonuses").
- Test units use the inert `t_neutral` faction (tests/helpers.ts); keep it that way.
- Run `npm run sim -- --runs 500`; the bot's win rate must stay 25-40%. Adjust overall
  difficulty with `battleBudget` in `src/content/acts/act1.ts`, not by breaking budgets.
- A new faction needs a colour in `factionColors` (src/ui/theme.ts), an emblem in
  `src/tools/genAssets.ts` (then `npm run assets`), a hue in `FACTION_HUE`
  (src/art/look3d.ts), and units: commons in `src/content/units.ts` and evolutions via
  `src/content/evolutions.ts`.
- Check the Factions tab of the library (`L`) shows the rule and ladder as intended.
