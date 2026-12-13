# Review, main (commit 5cb3b89), 2026-12-13

**Reviewed by**: Sonnet 5.5 review subagent (author on the same family; fresh context)
**Scope**: 77 files (generated PNGs and match bank excluded), commit range on main
**Verdict**: Changes requested

## Summary

The change adds The Legion (live neighbour count in `damage()`, `swap`, `formUp`, `hop`, wall pips) and the Orc Warbands (capped stacking `bloodlust` buff with `atCap` stats, `within` trigger filter, faction filter on `all`). The engine work is compact and deterministic, and the wall count rules (dead, underground, untouchable) are right. The headline problem is the Bloodlust cap: every unit-granted rage uses a hard-coded cap of 12 and no `atCap`, which breaks the tier cap and can silently remove the tier 2 lifesteal. Two spec acceptance criteria (AC-2 revived deaths, AC-4 cap flash) are not met.

## Major

### 🟠 Unit-granted rage uses its own cap (12, no atCap), breaking the tier cap and the tier 2 lifesteal, `src/core/battle/simulate.ts:3275`, `src/content/traits.ts:30`
**Problem**: `applyBuff` counts every `bloodlust` status against the `maxStacks` of the spec being applied. Trait buffs use cap 10 (tier 1) and 12 (tier 2, with `atCap` lifesteal). But every unit that grants rage (`grunt`, `ravager`, `bloodaxe`, `mountainhide`, `chieftain`, `warlord`, `bloodking`, `wolf_lord`, `blood_totem`, `skull_totem`, `spirit_caller`) calls `rage(12)` with no `atCap`. The `_full` status is only pushed by the application that lands the last stack.
**Why it matters**: (a) At tier 1 (cap 10) an orc can be fed to 12 by a totem, howl or Thick Skull, past the spec's cap (invariant "stacks never pass the cap"). (b) At tier 2, when a unit-granted stack takes an orc to 12 (Grunt's Thick Skull gives 2 stacks, the howl and totem give 1), `bloodlust_full` is never added, and the trait's later calls hit `have >= maxStacks` and return. The orc is at full rage without the 15% lifesteal for the rest of the fight (AC-3). The tier 2 balance numbers in the spec were measured with these units, so they are skewed too.
**Suggested fix**: Decide the cap and `atCap` at the orc, not at the caller: have `applyBuff` take the cap and the at-cap stats from the unit's active Bloodlust tier (or a stat), or have unit grants reuse the exact same spec as the trait tier. At minimum, push the `atCap` status whenever the count reaches the cap regardless of which application got it there. Add a test: tier 2, Grunt reaches 12 through Thick Skull, expect lifesteal.

### 🟠 A death undone by a revive gives no rage (AC-2 not met), `src/core/battle/simulate.ts:3779`
**Problem**: `die()` returns early after `onDeath` when `u.hp > 0` (revive), before `onEnemyDeath` / `onAllyDeath` fire (about line 3806). AC-2 says "a death that is undone by a revive included", and the Follow-up lists "a revived unit's death counts" as an Assumed decision.
**Why it matters**: The Barrow and anything with a revive feed no rage, against the spec. Not a crash, a behaviour gap.
**Suggested fix**: Either fire the Bloodlust trigger for the revive case too (a new trigger or an explicit rage call in the revive branch), or change the spec to say revived deaths don't count. Add a test either way.

## Minor

### 🟡 AC-4 cap flash is not built, `src/render3d/BattleView3D.ts:4452`
**Problem**: AC-4 requires "a unit reaching the cap flashes once". Only the red ring of marks was added (the Follow-up records "Build: rage marks" only, no deviation noted for the flash). The ring is also fixed at 12 marks while tier 1 caps at 10, so a full tier 1 orc never looks full.
**Suggested fix**: Add the flash when the `bloodlust` event stacks reach the cap, and size the ring to the cap, or record the omission as an Assumed deviation.

### 🟡 Totem and unit rage hard-code 12 although the totem's description says "another rage stack", `src/content/characters/orcs/blood_totem.ts:121`
**Problem**: Same root cause as the Major finding, noted separately because the totem's extra stack is always applied after the orcs' own, so on a tier 1 board it is the stack that pushes an orc from 10 to 11 and 12.
**Suggested fix**: Fixed by the cap change above.

### 🟡 `swap` comment promises a rooted check that isn't there, `src/core/battle/simulate.ts:2903`
**Problem**: The doc comment says "Not with ... a rooted one" but the code only checks `tunnel`. `leap` allows rooted units, so the code may be what you want, but swap also moves stunned and mid-channel allies without clearing anything.
**Suggested fix**: Fix the comment, or add the check. Decide on stunned targets.

### 🟡 Missing tests for the wall count rules, `tests/legion.test.ts`
**Problem**: The spec's key invariants (dead, untouchable and underground allies don't count; summons and the standard count; a charmed unit counts for its new side) are implemented in `alliesAround` but only the "one dies" case is tested. The tier 2 lifesteal (AC-3) and the revive case (AC-2) are untested too: `tests/orcs.test.ts` "at six orcs" only checks that the cap is reached, and its comment admits the `_full` marker is not asserted. The totem "doubles nearby deaths only" test is listed as a follow-up and absent.
**Suggested fix**: Add one test per rule, and a lifesteal test that heals an orc at full rage and not below it.

### 🟡 Pack Hunt / Skirmisher count any allied unit next to the target, including totems and standards, `src/core/battle/simulate.ts:3540`
**Problem**: `alliesAround(target, src.team, src)` counts summoned objects (a totem or standard planted beside an enemy) as an ally "holding" it. The spec text says "an orc next to it".
**Suggested fix**: Confirm intent; if only real fighters should count, skip units that never attack.

## Nits

- ⚪ `src/core/battle/simulate.ts:3733`, `alliesAround` takes `u` and `skip` that are always the same unit in the wall calls, and `o === u` is already excluded; the parameter is only needed for the `vsEngaged` call.
- ⚪ `src/core/battle/simulate.ts:2220`, `prevCount` is a field written per step like `prevKilled`; a nested trigger fired mid-step can overwrite it before a later effect of the same step reads it (same existing pattern as `prevKilled`).
- ⚪ `src/render3d/BattleView3D.ts:76`, `RAGE_MARKS = 12` and `WALL_MARKS = 3` duplicate the cap numbers in `src/content`; read them from the trait data.

## Strengths

- The wall is read live at the hit, so no refresh hooks can drift; dead, underground and untouchable neighbours are excluded, and the count is deterministic (grid lookup, no randomness).
- `swap`, `hop` and `formUp` keep the grid consistent: cells are cleared before both hops, ties are broken by distance then uid, and `formUp` respects tunnels, blocked cells and siege sides.
- Tooltip numbers all come from `{...}` tokens (a scan of all 36 unit files found no hand-typed digit), and the trait descriptions resolve against the buff data.
- `applyBuff` recursion for multi-stack grants is simple and keeps the event stream per stack.

## Test coverage

`tests/legion.test.ts` and `tests/orcs.test.ts` cover the exactly-4 gate, the 24% three-neighbour cut, the cap of three, each line's skill and most star twists, the wall pips and the rage count event. Not covered: wall exclusions (untouchable, underground, charmed), the tier 2 lifesteal, revived deaths, rage past the tier cap from unit grants, and the totem doubling only nearby deaths.
