# 0011. Faction pairs on small teams

**Date**: 2026-11-28
**Status**: Proposed

## Summary

On floor 1 the enemy is often just two 1★ units against your three. When both come from one faction,
their 2 unit bonus switches on, and some pairs won almost every time. This spec brings the Robots bonus
back into its budget (it was too strong at every tier), trims two 1★ units that carried their pairs, and
adds a test for the worst pairs. Decided in an unattended (`--auto`) run, so every decision here is
**Assumed**.

## Context

The report: "why did I lose this 3 vs 2, all 1 star?" Two unit enemy teams appear only on floor 1 (68% of
its fights): one rare (cost 2) and one common (cost 1). Three random commons beat such a pair 89% of the
time on average, but the losses come almost all from same faction pairs, measured over 60 trios each:

| Enemy pair                       | Enemy wins (bonus on) | Bonus off |
| -------------------------------- | --------------------- | --------- |
| Buzzsaw + Bulwark Bot (Robots)   | 96%                   | 25%       |
| Monk + Foot Archer (Templars)    | 82%                   | 0%        |
| Engineer + Bulwark Bot (Robots)  | 81%                   | 0%        |
| Frostweaver + Spellguard (Mages) | 69%                   | 9%        |
| Mistwalker + Spellguard          | 68%                   | 74%       |

Faction bonuses are sized for full teams (`npm run factions` measures them in teams of six), but every
member of a two unit team gets them. Robots also read STRONG at every tier (7.6%, 7.2% and 6.9% team power
a slot, band 3% to 5.5%): repairing 5.4% of max health a second is the largest heal in fair fights. The
mages' 2 unit bonus was already cut in spec 0010, and the Monk's heal with it. Mistwalker wins its pairs
even with bonuses off: it is the strongest rare 1★.

## Requirements

**Acceptance criteria**:

- **AC-1**: `npm run factions`: every Robots tier is inside its band, and no tier of any faction is out of
  budget.
- **AC-2**: Monk + Foot Archer, Engineer + Bulwark Bot, Frostweaver + Spellguard and Mistwalker + Spellguard
  each beat three random commons at most 60% of the time (`tests/pairs.test.ts`, 30 fixed trios).
- **AC-3**: Numbers only (faction bonus values, character numbers). Higher tiers stay at least as strong.
- **AC-4**: `npm run check` passes; the bot win rate stays between 25% and 32%.

## Options considered

### Option 1: Trim the bonuses and the two 1★ outliers

Robots repair 5.4% to 3% (2 units) and 3.5% (4 and 6 units); Mistwalker's health and attack ×0.9;
Buzzsaw's 1★ spin 170 to 150 damage.

**Pros**: fixes the budget flag and the pairs together; numbers only.

**Cons**: Robots lose some identity; Buzzsaw + Bulwark still wins 79% (its shield is spec 0012's job).

### Option 2: Scale faction bonuses with team size

**Pros**: fixes every small team case at once.

**Cons**: changes how faction bonuses work, which needs your decision; it also changes every faction's
budget.

## Decision

**Chosen option**: Option 1.

## Rationale

Robots were out of budget anyway, and their repair is what flips the Robots pairs (25% to 96% for Buzzsaw +
Bulwark). Templars' armor bonus is inside its band (3.1% a slot) and its pair dropped to 48% once the Monk's
heal was cut in spec 0010, so it stays. Option 2 is the cleaner long term fix but changes the rules.

## Feature design

**Value sourcing**:

| Value                                   | Source                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------ |
| Robots repair 3% / 3.5% / 3.5% a second | `src/content/traits.ts`, robots thresholds                               |
| Mistwalker 610 health, 60 attack        | `src/content/characters/ninjas/ninja_mistwalker.ts`                      |
| Buzzsaw spin 150 at 1★                  | `src/content/characters/robots/robot_saw.ts`, `saw_spin` per star values |

## Build plan

1. Robots repair, Mistwalker, Buzzsaw spin, satisfies **AC-1**, **AC-3**.
2. `tests/pairs.test.ts`, satisfies **AC-2**.
3. `npm run factions`, `npm run check`, sim, satisfies **AC-1**, **AC-4**.

## Consequences

**Positive**: floor 1 fights against a faction pair are winnable; Robots are back in budget.

**Negative / tradeoffs**: Robots and Mistwalker players lose some strength. Buzzsaw + Bulwark Bot still wins
79% until the shield change in spec 0012.

## Follow-up

- [ ] Assumed: the 60% limit and the four pairs in the test.
- [ ] Consider faction bonuses that scale with team size (needs a rules decision).
