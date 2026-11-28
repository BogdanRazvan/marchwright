# 0012. Tank stacking and shields

**Date**: 2026-11-28
**Status**: Proposed

## Summary

Two player reports: "massing tanks is overpowered" and "tanks that get a shield feel like their shield is
impossible to break". Both were true: more tanks kept winning more, and shield tanks soaked 30% to 45% of
their health again in shields each fight. This spec adds a team mix report (`npm run comps`), cuts every
tank shield to three quarters, rebalances the two faction tiers that moved, and eases late enemy budgets so
the bot's win rate stays where it was. Decided in an unattended (`--auto`) run, so every decision here is
**Assumed**.

## Context

Measured on the original content (random 5 unit teams, real content, faction bonuses on):

| Tanks in the team                    | 0   | 1   | 2   | 3   | 4   | 5   |
| ------------------------------------ | --- | --- | --- | --- | --- | --- |
| 2★, against floors 10 / 12 / 14      | 8%  | 15% | 21% | 35% | 29% | 32% |
| 2★, against balanced teams (2 tanks) | 22% | 44% | 53% | 51% | 61% | 55% |
| 3★, against balanced teams           | 28% | 48% | 53% | 51% | 54% | 66% |

At 3★ an all tank team beat balanced teams two times out of three. Tanks give up little for their
toughness (at 2★: 1.5 times a fighter's physical toughness, 17 times its magic resist, 56% of its
damage), and their shields are bigger than they look:

- Shields soak damage after armor and magic resist, so a 459 shield on a unit with 94 armor blocks about
  890 physical damage.
- Tanks start with a third of their mana and gain mana when hit, so a shield is up about 30% of their
  life; per fight, shield tanks soaked 33% to 45% of their max health in shields (Knight, with none, 0%).

Specs 0009 to 0011 already eased this (5 tanks against balanced teams: 50% at 2★, 57% at 3★).

## Requirements

**Acceptance criteria**:

- **AC-1**: `npm run comps` prints the table above for the current content and flags any check that
  rewards stacking tanks.
- **AC-2**: An all tank team wins at most 50% of its battles against balanced teams at 2★ and at 3★
  (`tests/comps.test.ts`), and on the hard floors it does no better than the best team with 1 to 3 tanks.
- **AC-3**: Numbers only: shield amounts, faction bonus values, enemy budgets. Shields still soak damage
  after armor (changing that is a rules decision, see Follow-up).
- **AC-4**: `npm run factions`: every tier inside its band. `npm run check` passes. The bot win rate stays
  between 25% and 32% on seeds 1 to 500 and on seeds 2000 to 2399.

## Options considered

### Option 1: Shields to three quarters

Every shield a tank casts or gets from its passive (Bulwark's Fortify, Spellguard's barrier, Grove
Warden's, Marshal's, and the Bastion path's 6% of max health, now 4.5%) is 75% of before.

**Pros**: the strongest single lever (all tanks at 3★: 57% to 44%), and it answers the shield report
directly.

**Cons**: Robots, whose tanks lean on shields, drop below their faction band and need their repair back.

### Option 2: Tank armor and magic resist to 80%

**Pros**: simple.

**Cons**: weaker effect (3★ all tanks still 53%), and it hits tanks without shields as hard as those with.

### Option 3: Shields soak damage before armor

**Pros**: the number on the shield is what it blocks, which is what a player expects.

**Cons**: changes how battles work, which needs your decision.

## Decision

**Chosen option**: Option 1. Shields soak 75% of before. Then:

- Robots' 2 unit repair goes back to 3.5% a second (spec 0011 had 3%), since the shield cut left that
  tier WEAK (2.7% a slot).
- Rangers' 2 and 4 unit bonus goes from 15% to 18% more damage per cell (the 2 unit tier read WEAK, 2.4%).
- Enemy budgets on floors 8 to 14 go down by 1 to 3 (`battleBudget` 14, 16, 18, 20, 22, 24, 26 to 13, 14,
  16, 17, 19, 21, 23): stronger evolved units (spec 0009) had made late floors harder for the bot.

## Feature design

**Measurement** (`src/tools/compPower.ts`): random teams of 5 drawn without repeats from the player units of
one star, split into tanks (`role` tank) and the rest. Head to head: 120 battles against random teams with
2 tanks, sides swapping every other battle. Hard floors: 80 random 2★ teams, each against the generated
enemies of floors 10, 12 and 14.

**Value sourcing**:

| Value                            | Source                                                      |
| -------------------------------- | ----------------------------------------------------------- |
| Tank shield amounts              | the `shield` effects in the 19 tank character files (×0.75) |
| Robots repair 3.5% / 3.5% / 3.5% | `src/content/traits.ts`                                     |
| Rangers 18% / 18% per cell       | `src/content/traits.ts`                                     |
| Enemy budgets                    | `src/content/acts/act1.ts`, `battleBudget`                  |

## Build plan

1. `npm run comps` (`src/tools/comps.ts`, `src/tools/compPower.ts`), satisfies **AC-1**.
2. Shields ×0.75 in the tank files, satisfies **AC-2**, **AC-3**.
3. Faction retune and enemy budgets, satisfies **AC-4**.
4. `tests/comps.test.ts`; update the pinned ranger value in `tests/items.test.ts`, satisfies **AC-2**.

## Consequences

**Positive**: 2 or 3 tanks is now the best team (all tanks at 3★: 66% to 46% against balanced teams); shields
are smaller.

**Negative / tradeoffs**:

- A merge note: `isTank` reads `role`, which the battle styles work (spec 0008) replaces with `styles`; after
  merging, it becomes `styles.includes('tank')`.
- Buzzsaw + Bulwark Bot on floor 1 still beats three commons 83% of the time (96% before spec 0011): two
  robots both repair, and a bonus sized for six can't be right for two without a rules change.

## Follow-up

- [ ] Assumed: shields ×0.75, the 50% limit, the budget changes.
- [ ] Needs your decision: shields soak damage before armor (so the number shown is what it blocks).
- [ ] Needs your decision: faction bonuses that scale with team size (fixes floor 1 pairs for good).
- [ ] When the battle styles work (spec 0008) merges, change `isTank` in `src/tools/compPower.ts` from `role`
      to `styles.includes('tank')`; `draw` now throws if the tank pool comes up empty, so a miss fails loudly.
