# 0048. The Northmen raider line

**Date**: 2026-12-02
**Status**: In Progress

## Summary

The Northmen get a second common: Raider, then Reaver, then Frostbane, a cheap Blade who shatters frozen
foes. He hits much harder against chilled enemies (Shatter), chills on his own with every 4th hit, and his
ability, Hew, breaks the ice: against a chilled target it ends the chill for a big burst of damage. Alone he
works; beside the Rune Carver or the Fimbul King he shines.

## Context

Northmen have four lines (Bearsark, Harpooner, Rune Carver, Shieldmaiden). The character builder's faction
rules (2026-12-02) ask for 6 lines, at least 1 common, and the Northmen specialty: raw damage and frost.
This line is the cheap frost payoff;
spec 0049 (the Fimbul King) is the frost engine at the top. A frost common line (Thrall Raider, Frost Raider,
Winter Jarl, spec 0033) existed until 2026-12-01, when you removed it; this is a new design that reuses only
the word "Raider". The Northmen trait already chills every basic attack at an even count (`frost` dot,
`src/content/traits.ts`); you chose to count it as chilled and tune for it, so the Raider's own frost covers
an odd count. You chose
the names, every 4th hit chilling ("he can chill on his own but benefits if others chill first"), Hew, and
left Shatter's size to balance.

## Requirements

**User stories**:
- As a player, I want a cheap Northman who rewards building around frost.
- As a player, I want a choice in the moment: keep an enemy slowed, or break the ice for damage.

**Acceptance criteria**:
- **AC-1**: Three units in `src/content/characters/northmen/`: `raider` (1★, common, `cost` 1), `reaver`
  (2★, `cost` 4), `frostbane` (3★, `cost` 12, `lineEnds`). Northmen, class `blade`, style `dps`, melee.
  `cost` is the one value for price, worth and enemy budgets.
- **AC-2**: Chilled: an enemy is chilled while it carries a live damage over time (until after the current
  tick) whose id is in `CHILL_DOTS` = `frost` (the Northmen trait, rune bursts, `frost()` items), `chill`
  (Brynhild, Frostbite) or `winter` (spec 0049). One engine check, `chilled(u)` in `src/core`, the id set a
  core constant (core imports no content).
- **AC-3**: Shatter (passive): his attacks and abilities deal more damage to chilled enemies, a new stat
  `vsChilledPct` (default 0). Applied in `damage()` after the dodge, block, spread and crit roll and before
  the Paladin's share (spec 0046) and armor, only for causes `attack` and `ability` (never dot, reflect,
  shared, overtime). Size tuned by the tools assuming chill is usually on with an even Northmen count.
- **AC-4**: Frostbite: every 4th of his basic attack hits on the same target (`onAttackHit`, `everyN: 4`,
  `sameTarget: true`; dodged and blocked hits don't count, ability hits don't count) puts a `chill` on it:
  2s, slow stats from `ELEMENTS.frost`, a token damage (the smallest the dot rules allow).
- **AC-5**: Hew (ability): a heavy blow on his target. If the target was chilled before the blow and the blow
  deals damage (`dealt > 0`; an untouchable target keeps its chill), every `CHILL_DOTS` dot on it ends
  (`statusEnded` each, slows recomputed at once) and the blow is multiplied by its bonus (starting ×2),
  multiplicative with Shatter.
- **AC-6**: Looks: human kit, a hand axe and a fur pelt (the Northmen marks), frost growing across stars
  (a rime blue tint, ice on the axe at 3★); a pixel sprite per star; distinct silhouettes and faces.
- **AC-7**: Tooltips use `{...}` tokens only.
- **AC-8**: Balance: each star steps over the last by at least +100% (`npm run stars`), peers within ±0.3,
  `sim`, `factions` and `evolutions` before and after in `docs/PLAN.md`. Tests updated: `tests/content.test.ts`
  roster counts (Northmen commons 1 → 2), `tests/figures.test.ts`, `tests/factionLooks.test.ts`,
  `tests/sprites.test.ts`, `tests/looks.test.ts`, plus `tests/raider.test.ts` for the mechanics.

## Options considered

### Option 1: Self sufficient payoff (chosen)
Shatter plus a little frost of his own (every 4th hit). **Pros**: never a dead pick on floor 1; better with
frost allies. **Cons**: less of a drafting puzzle than a pure payoff.

### Option 2: Pure payoff
No frost of his own. **Pros**: a sharp team building choice. **Cons**: useless without frost; a common that
fails early.

## Decision

**Chosen option**: Option 1.

**Implementation skills**: `character-builder` (`.agents/skills/character-builder/`)

## Rationale

A cost 1 common must work alone on floor 1, so he makes some frost himself; the bigger payoff comes from
others' frost, which is your "benefits if others chill first". Hew turns the slow into a decision instead of
a passive bonus, the kind of mechanic your rule asks for.

## Feature design

**Data model sketch**: `CharacterDef` × 3. New stat `vsChilledPct` (default 0 in
`config.battle.defaultStats`). Core constant `CHILL_DOTS` and `chilled(u)`. Frostbite: a passive trigger
`onAttackHit` with `everyN: 4`, `sameTarget: true`, a `chill` dot. New effect `breakChill: { bonusPct }` on
Hew's damage step: reads `chilled(target)` before the hit, multiplies the damage, strips the dots after a hit
that dealt damage.

**Value sourcing**:
| Action | Value | Source |
|---|---|---|
| Shatter | extra damage | `vsChilledPct` at his stars, applied in `damage()` when `chilled(target)` |
| Frostbite | which hit | `everyN: 4` counter on the trigger |
| Hew | bonus | `breakChill.bonusPct` in the ability data |
| Chilled | yes or no | `chilled(u)`: a live dot with id `frost` or `chill` |

**Key invariants**: Shatter and Hew's bonus multiply the raw damage before armor; Hew removes the chill only
when it hits (not dodged or blocked); `src/core` stays pure.

**Security model**: none.

**Critical test scenarios**:
- Shatter: the same blow on a chilled and an unchilled dummy differs by the stat, verifies **AC-3**.
- Frostbite: the 4th hit on one target chills it; switching targets restarts the count, verifies **AC-4**.
- Hew: on a chilled target it ends the chill and deals the bonus; on an unchilled one, no bonus, verifies
  **AC-5**.

## Build plan

1. Engine: `chilled(u)`, `vsChilledPct` in `damage()`, the `breakChill` effect; tests, satisfies **AC-2**,
   **AC-3**, **AC-5**.
2. Content: three character files, Frostbite trigger, Hew, tokens, registration, roster counts, satisfies
   **AC-1**, **AC-4**, **AC-7**.
3. Art: looks, figures, sprites, satisfies **AC-6**.
4. Balance: tools before and after, tune Shatter and Hew, record, satisfies **AC-8**.

## Consequences

**Positive**: a cheap Northmen frost payoff; frost becomes a team plan. **Negative**: one more check in
`damage()`. **Neutral**: `chilled` is shared with spec 0049.

## Assumptions to ratify

- Chilled counts the trait's `frost`, Frostbite's `chill` and the Fimbul King's `winter`.
- Frostbite chill: 2s, token damage. Hew bonus ×2. Shatter +40 / 60 / 80%: starting points, tuned.
- 2★ cost 4 and 3★ cost 12, like the other common lines. Built before spec 0049.
