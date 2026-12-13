# 0034. Battle variance: damage ranges, critical hits, fresh seeds

**Date**: 2026-12-01
**Status**: Accepted (built 2026-12-01)

## Summary

Right now the same fight always ends the same way, because each battle's seed (the number that drives
all its dice) is fixed by the run seed, the map node and the attempt. This spec gives every fight start
a fresh seed, makes attack and ability damage land within 10% either way of its value, and adds a 5%
chance to crit for 1.5x damage. Battles stay seeded (worked out up front, then replayed by the
renderer), so a saved battle still rewatches exactly. Terrain (rivers, bridges) is a separate spec.

## Context

`simulate` (`src/core/battle/simulate.ts`) already rolls a seeded `Rng` for dodge, miss, tie breaks,
random targets and double casts. But `startBattle` in `src/core/run/run.ts` seeds it with
`hashSeed(run.seed, 'battle', node, attempt)`, so any refight of the same node and attempt (a reload, a
replayed run seed) reproduces the fight exactly. And most units never touch the dice, so even across
seeds many fights play out the same.

`src/core` must stay pure and deterministic (no `Math.random`, no `Date`); the renderer replays a battle
from its stored `BattleInput`. So the dice stay seeded, and the fresh randomness has to come from outside
core, as an input.

## Requirements

**User stories**:
- As a player, I want a refought battle to be able to end differently, so fights feel alive and a close
  loss is worth another try.
- As a player, I want to see when a big hit was a critical hit.

**Acceptance criteria**:
- **AC-1**: Each press of Fight (the button, or the Enter hotkey in `App.tsx`) starts the battle with a fresh seed made
  in the UI layer. Starting the same prepared battle again (after a reload, a boss retry, or a replayed
  run seed) can give a different result.
- **AC-2**: The seed is stored in the battle phase's `BattleInput`, so a saved battle reloads and
  rewatches identically. `startBattle` without a seed still uses the old `hashSeed(...)`, so the bot,
  `npm run sim` and the tests stay reproducible.
- **AC-3**: Every hit with cause `attack` or `ability` is multiplied by a roll in
  `[1 - damageSpread, 1 + damageSpread]` before armor and resist, with `damageSpread = 0.1` in
  `src/content/config.ts`. Causes `dot`, `reflect`, `item`, `trait`, `overtime` and statue hits
  (`hitsToBreak`) stay exact.
- **AC-4**: The same hits crit with chance `critChance` (new stat, default `0.05`) for `critDamage`
  times damage (new stat, default `1.5`), applied after the range roll. Both are `Stats` keys with
  defaults in `config.battle.defaultStats`, so items, traits and evolutions can change them.
- **AC-5**: When `damageSpread` is 0 the range roll draws nothing from the `Rng`, and when a unit's
  `critChance` is 0 the crit roll draws nothing, so turning them off leaves the dice stream exactly as
  it is today.
- **AC-6**: The `damage` event carries `crit: true` on a critical hit. The battlefield shows that hit's
  number in yellow, large, with a `!` after it.
- **AC-7**: The damage report (`battleMeter`, spec 0015) counts crits per unit and the panel shows the
  count.
- **AC-8**: `sim`, `factions`, `comps` and `stars` are run before and after, both recorded in
  `docs/PLAN.md`. No retune unless a check leaves its band. `npm run check` passes.

## Options considered

### Option 1: Fresh seed from the UI on each start (chosen)

The UI makes a random seed and passes it in the `startBattle` action. Core stays pure.

**Pros**: refights really differ; saved battles still replay; core untouched in spirit.
**Cons**: reloading a save before a fight lets the player reroll it.

### Option 2: Seed from run seed plus a start counter

Fully reproducible from the run seed; retries differ.

**Pros**: bug reports reproduce from the run seed alone.
**Cons**: reloading and fighting again gives the same result, which is what you asked to change.

### Option 3: Fresh seed plus a debug pin

Option 1 with a dev switch that pins the old seed.

**Cons**: extra surface for no current need; `npm run battle -- --seed` already reproduces a fight.

## Decision

**Chosen option**: Option 1. Each battle start takes a fresh seed from the UI, and attack and ability
hits roll a 10% range and a 5% chance to crit for 1.5x.

## Rationale

You want refights to differ, and only outside entropy does that while keeping `src/core` pure. Storing
the seed in `BattleInput` (already saved) keeps rewatches exact with no save migration. The range roll
sits before armor so armor still scales it. The crit sits after the range so a crit is always a clear
step up. Skipping the roll when a value is 0 keeps existing seeded tests valid when they turn the dice
off.

Crits add about 2.5% average damage to both sides, which mostly cancels out, so the plan is to measure
rather than retune up front.

## Feature design

**Data model sketch** (no persisted shape change, no save migration):
- `PlayerAction` `startBattle`: `{ type: 'startBattle'; seed?: number }` (`src/core/run/types.ts`).
- `GameConfig.battle.damageSpread: number` (`src/core/config/types.ts`, value `0.1` in `config.ts`).
- `Stats.critChance: number` (0..1) and `Stats.critDamage: number` (multiplier), defaults `0.05` and
  `1.5` in `config.battle.defaultStats`; both added to the stat key unions in `config/types.ts`.
- `BattleEvent` `damage`: `crit?: true` (`src/core/battle/types.ts`).
- `MeterRow.crits: number` (`src/core/battle/meter.ts`).

**Where the rolls go**: in `Battle.damage`, only when `cause` is `attack` or `ability` and the target
has no `hitsToBreak`, and only after every early exit (dodge, the statue branch, the
`blockFirstAttacks` branch), so a dodged or blocked hit draws no dice. Roll into a new variable
`rolled`, never reassign `raw`:
`rolled = raw * (1 + damageSpread * (2 * rng.next() - 1))`, then
`if (src && src.stats.critChance > 0 && rng.chance(src.stats.critChance)) rolled *= src.stats.critDamage`.
In practice this means computing the resisted damage from `rolled` instead of `raw`; move the block
check above the resist math if needed, keeping its behaviour. Resist, `damageTakenFromOthers` and
`damageReductionFlat` then apply to `rolled`, and the existing `Math.round` and minimum of 1 for
attacks stay at the end. A blocked hit's reflect keeps using the unrolled `raw`.

**Crit flag**: set `crit: true` only on the final `damage` emit (the one with the real amount), never on
the `amount: 0` blocked emits. A crit fully absorbed by a shield, or clamped to 1, still carries it.

**Follow on effects**: lifesteal, `onAttackHit` and `onAbilityHit` procs and `prevDamage` already read
`dealt`, so they take the rolled and crit value with no change. A double cast (`doubleCastChance`) and
each target of an area ability roll their own range and crit.

**Stat wiring** for `critChance` and `critDamage`: the `Stats` interface (`src/core/stats.ts`), the
clamps in `src/core/units.ts` (`critChance` 0..1, `critDamage` at least 1), the key list in
`src/core/scalar.ts`, the `defaultStats` key union in `src/core/config/types.ts`, and the stat labels in
`src/ui/format.ts`.

**Seed**: `store.ts` `dispatch` only touches `startBattle` actions with no `seed`, and copies the action
(`{ ...action, seed }`) rather than mutating it; a given seed is kept. Both call sites (the Fight button in
`Screens.tsx`, the Enter hotkey in `App.tsx`) go through it. `createRng` already takes the value
`>>> 0`. Nothing else creates a battle seed: the enemy preview and the boss retry (`attempt + 1`) both
lead to a new `startBattle`. Saves store the whole phase, `input.seed` included, so no migration.

**Tools**: `bot.ts` sends no seed and keeps `hashSeed`. `npm run battle -- --seed` needs no change but
now shows variance; if it prints the meter, it prints crits too.

**Value sourcing**:
| Action | Value | Source |
|---|---|---|
| startBattle (UI) | battle seed | `crypto.getRandomValues` (32 bit) in `src/ui/store.ts` `dispatch`, added when a `startBattle` action has no seed |
| startBattle (core) | battle seed | `action.seed ?? hashSeed(s.seed, 'battle', node, attempt)` |
| damage | range factor | `config.battle.damageSpread` and the battle `Rng` |
| damage | crit chance, multiplier | attacker's `stats.critChance`, `stats.critDamage` |
| damage event | `crit` | the crit roll above |
| meter | `crits` | count of `damage` events with `crit` from that unit |
| floating number | crit look | `crit` on the event, in `BattleView3D` `case 'damage'` |

**Key invariants**:
- `src/core` never reads outside entropy; the seed arrives in the action.
- Same `BattleInput`, same battle, always.
- With `damageSpread = 0` and `critChance = 0` the event log matches today's byte for byte.

**Critical test scenarios**:
- Two `startBattle`s with different seeds on the same prepared state can give different event logs;
  same seed gives the same log, verifies **AC-1**, **AC-2**.
- `startBattle` with no seed uses `hashSeed`, verifies **AC-2**.
- Over many attacks, every hit is within `±10%` (before armor) and `dot`, `reflect` and statue hits are
  exact, verifies **AC-3**.
- With crit chance 1 every attack and ability hit is 1.5x and flagged `crit`; with 0 none are, verifies
  **AC-4**, **AC-6**.
- With both off the log equals the log from a baseline run, verifies **AC-5**.
- Meter counts crits per unit, verifies **AC-7**.

## Build plan

1. [x] Config and stats: `damageSpread`, `critChance`, `critDamage`, types and defaults. Satisfies **AC-3**,
   **AC-4**.
2. [x] The rolls in `Battle.damage`, the `crit` flag on the event, skip rules. Satisfies **AC-3**, **AC-4**,
   **AC-5**, **AC-6**.
3. [x] Fix tests that assert exact damage: add `exactCtx()` to `tests/helpers.ts`, a context with
   `damageSpread: 0` and `defaultStats.critChance: 0`. Switch every failing test that needs exact numbers
   to it (expect callers of `createGameCtx()` such as `pairs`, `comps`, `mechanics`, `empire`, and the
   `run.test.ts` battles). Units with their own stats get crit from `defaultStats`, so the helper covers
   them. Satisfies **AC-5**.
4. [x] `startBattle` seed: optional `seed` on the action, the fallback in `run.ts`, the fresh seed in
   `store.ts` `dispatch` (see **Seed** above). Satisfies **AC-1**, **AC-2**.
5. [x] Crit number in `BattleView3D`; `crits` in `battleMeter`, shown in `src/ui/components/DamageMeter.tsx`;
   update `tests/meter.test.ts` for the new field. Satisfies **AC-6**, **AC-7**.
6. [x] New tests in `tests/variance.test.ts` (scenarios above).
7. [x] Balance: before any code change, on the current HEAD run `npm run sim -- --runs 500`, `npm run factions`,
   `npm run comps`, `npm run stars`; run the same after. Log both in `docs/PLAN.md`, and flag any number
   that leaves its band. Satisfies **AC-8**.

## Consequences

**Positive**:
- Refights can differ; close losses are worth a retry.
- Crit stats give items, traits and evolutions a new lever.

**Negative / tradeoffs**:
- A player can reload a save before a fight to reroll it.
- Balance tools report a little more noise per run; use enough runs.
- Any test asserting exact damage needs the exact helper.

**Neutral**:
- No save migration: the seed was already in `BattleInput`.

## Follow-up

- [ ] Terrain: rivers, bridges and other obstacles, its own `/architect` pass (pathing, placement, map
      generation, 3D art, balance).
- [ ] Show crit chance in the unit detail panel through tooltip tokens, once something changes it.
