# Review, raz-modex/main, 2026-11-29

**Reviewed by**: Claude Sonnet 5.5 (author on the same family; fresh review pass)
**Scope**: 137 files (about 63 deleted ninja files skipped), branch vs 7f27240 (specs 0013 and 0014)
**Verdict**: Approve with nits

## Summary

The change replaces the ninja faction with the Eastern Empire (nine characters, two summons, about a dozen general battle mechanics) and adds a second act (`actCleared` phase, `shiftMap`, `localFloor`, Iron Shogun boss). I traced the new simulate.ts paths and the act transition and found no blocker or major. New mechanics are neutral when their stats are 0 or their options are unset (multiplying by exactly 1, no extra RNG draws), so existing battles keep their order and results. The findings are edge cases, a few thin tests, and save validation gaps.

## Minor

### 🟡 `perUnitLimit` keys on the wrong unit for `onAllyAttacked`, `simulate.ts:1630`

**Problem**: `other = pc.eventTarget ?? pc.eventSource`. For `onAllyAttacked` the event target is the ally that was hit, so a limit there would count per ally, not per attacker. For `onAttackHit` (Genin) it is correct.
**Why it matters**: Latent trap for the next faction that combines the two; the doc comment says "event target, else the event source" but the trigger's natural subject is the attacker.
**Suggested fix**: Either key on the event source for `onAllyAttacked`, or reject the combination in `buildContentIndex`.

### 🟡 `hitsToBreak` value is only a flag, `simulate.ts:1403`, `thera_statue.ts`

**Problem**: Damage becomes exactly 1 and the statue breaks when its `maxHp` (6) reaches 0. The stat value 6 is never used as a count, and the description token `{stats.flat.hitsToBreak}` reads it.
**Why it matters**: Any max health modifier on the summon (team trait or item mods that apply to summons) or a heal changes "exactly 6 attacks" while the tooltip still says 6.
**Suggested fix**: Make the stat drive the health pool (set hp and maxHp to it when the unit is made), or state in the types doc that maxHp must equal it and add a content check.

### 🟡 `duelDodge` undercounts in-flight shots, `simulate.ts:1396`

**Problem**: `attackersOf` counts enemies whose current `target === u` at the moment the hit lands. A ranged attacker that retargeted (taunt, `dropTarget`, target swap) while its shot was in flight is not counted, and enemies merely walking toward the unit are.
**Why it matters**: The Samanera's one-on-one bonus can flicker; low impact on balance.
**Suggested fix**: Accept and document, or count the attacker of the hit in addition to the others.

### 🟡 Save check does not validate the `actCleared` phase, `save.ts:131-170`

**Problem**: `checkRun` only checks the phase kind. A save with `actCleared` and a missing or out-of-range `act` loads, then `leaveNode` fails with "No act follows" and the screen offers no way out.
**Why it matters**: Only reachable through a hand-edited or corrupted save, but the loader's job is to guarantee the reducer will not dead-end. It also does not check `livesLostByFloor` length against the map offset (the write at `run.ts:399` tolerates it).
**Suggested fix**: Require a valid integer `act` below the act count for `actCleared`, and optionally that `v.act` matches the map's `firstFloor`.

### 🟡 Several AC-3 mechanics are tested weakly or not at all, `tests/empire.test.ts`

**Problem**: (1) First Strike uses a single dummy, so "once per enemy" is not distinguished from "once per battle"; add a second enemy and expect two bonuses. (2) `sameTarget` resetting the count on a target change is never exercised (Flurry only checks the happy path). (3) The `everyN` plus `consumesCharge` semantic change (a charge spent on every counted hit) has no direct test. (4) `hitsToBreak` ignoring abilities and DoTs is untested. (5) Still Mind runs 8 seeds against thresholds 0.18 with expected rates 0.25 and 0.10: it is deterministic but sits close to the line, so any RNG draw order change will flip it with no real regression.
**Why it matters**: The spec says each mechanic is tested; these would pass even if the option were ignored.
**Suggested fix**: Add the two-enemy First Strike case, a Flurry run that switches targets and expects no stun and the buff gone after three hits, and an area spell on the statue. Widen the Still Mind sample.

### 🟡 Stray scratch files committed, `untitled.excalidraw`, `untitled-2.excalidraw`

**Problem**: Two empty Excalidraw canvases were added at the repo root in the act 2 commit.
**Suggested fix**: Remove them.

### 🟡 Act 2 offer odds are clamped to floor 15's row, `offers.ts:30`

**Problem**: `rarityOdds` has 15 rows and run floors go to 30, so act 2 always rolls with the last row. The spec logs this as a follow-up and AC-3 says odds "use the run floor", which is only true by clamping. `buildContentIndex` checks `odds.length >= floors` per act, not against the run floor total.
**Suggested fix**: Keep the follow-up open; consider a content check that warns when an act's run floors exceed the table so the clamp is a visible choice.

## Nits

- ⚪ `samanera_monk.ts` Still Mind says "Blocks ... of attacks" but implements a dodge (dodge animation and `onDodge` triggers fire). Word it as "dodges".
- ⚪ `simulate.ts` `castFree` fires `onCast` item triggers on every free cast (Chūnin every 5th attack). Probably intended; worth a line in the `everyAttacks` doc comment.
- ⚪ `simulate.ts:1521` `onAllyAttacked` fires for every living ally including summons and statues, even when the hit killed the victim. Fine today (Gokenin filters on ranged allies); note for later users.
- ⚪ `acts.test.ts` "budgets act 2's enemies" bounds (above act 1's first budget, at most act 2's first) are loose; they do catch a wrong floor lookup (budget 0), so keep it, but a tighter lower bound is cheap.
- ⚪ `sim.ts` "of those that reached it" for act 2 divides by act 1 clears, which is right; the label for act 1 omits it. Consistent, just wording.

## Strengths

- Neutral by construction: every new multiplier and stat defaults to exactly 1 or 0, and the new RNG-consuming paths (`excludeSelf`, `adjacentFirst`, `duelDodge`) are gated, so existing battle seeds keep their results. `fireReg` guards (`cooldownSec`, `perUnitLimit`) run before the count, and `spendCharge` is a clean extraction.
- Act transition is small and sound: `startAct` draws the map from the persisted `map` stream, `shiftMap` rewrites ids and `next` consistently, `activeFloor` keeps the same arithmetic for act 1, `localFloor` falls back safely, and `livesLostByFloor` is grown for the offset. Old saves load unchanged (no `firstFloor`).
- Content validation grew with the mechanics (range checks on `everyN`, `perUnitLimit`, `minDistance`, `cooldownSec`, `everyAttacks`, `maxCasts`, filter/trigger pairing, `sameTarget` needing `everyN`).
- Balance changes are measured and logged in PLAN.md and the specs, including the Templar and Mage retunes forced by the ninja removal.

## Test coverage

Good breadth: every new character mechanic has at least one battle test (ramp cap, free cast every 5th attack, ward, maxCasts, duel dodge, Flurry stun, first-two blocks, reflect and statue with exactly 6 chips, reach bonus, shove, cooldown, Bow and Blade), plus act tests for the shift, the transition, enemy budgets and act 2 saves. Gaps are listed under the weak-tests finding above, and there is no test for loading an old save without `firstFloor` in a battle phase or an `actCleared` save with a bad `act`.
