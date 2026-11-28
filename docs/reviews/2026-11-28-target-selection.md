# Review, raz-modex/main, 2026-11-28

**Reviewed by**: Claude Sonnet 5.5 (author on same family; fresh reviewer)
**Scope**: 5 files (1 commit, 43d7b25..HEAD)
**Verdict**: Changes requested

## Summary

The targeting change itself is small, deterministic and matches AC-1..AC-6 for default config: one RNG draw only when 2+ enemies are in reach, units sorted by uid, no Math.random, fallback to nearestEnemy unchanged. Full suite passes (238 tests). The headline problem is that the commit also ships an unrelated, unspecified gameplay change (`shutDown` of losing-side summons) that is not in spec 0003, not in the commit message, and not in PLAN.md. A secondary gap is that AC-7 claims tests for leaving reach and stealth, which do not exist.

## Major

### 🟠 Unspecified behavior change: losing-side summons are shut down at battle end, `src/core/battle/simulate.ts:363-365, 1184-1190`

**Problem**: `run()` now kills every living summon of the non-winning team after the loop and emits `unitDied` (killer null) for each, plus a new `shutDown()` method. Spec 0003 (Summary, Requirements, Build plan, Consequences) and the PLAN.md entry do not mention it. The previous contract, asserted by the old test ("turrets still stand", survivors include them), is reversed and the test rewritten to match. Nothing is wrong with the idea (it likely exists because random targeting now kills turrets mid-fight, so the old test no longer found a standing turret), but it is a separate decision.
**Why it matters**: It changes the event stream (extra `unitDied` events at the end tick, `survivors`, `stats[].survived`) for every battle with a summon, and it changes what the 3D view plays at battle end (turrets collapse at the final tick). It also skips `onDeath`/`onKill` and the grid cleanup is duplicated from `die()`. The balance numbers recorded in PLAN.md were presumably measured with it included, so they are not attributable to targeting alone. A reviewer or spec reader cannot find the decision.
**Suggested fix**: Either split it into its own commit with a spec/Assumed entry (and a note that BattleView3D line ~2873 consumes survivors), or document it in spec 0003 Decision and Consequences and in PLAN.md. Confirm the view handles a `unitDied` emitted on the same tick as `battleEnded`.

## Minor

### 🟡 AC-7 says tests cover leaving reach and stealth; they do not, `tests/battle.test.ts:120-187`

**Problem**: The new `target choice` block covers: random pick plus stickiness (would fail on the old nearest-first rule: all three dummies are equidistant, old rule always picks the first, so `firsts.size > 1` fails), melee adjacency (would also pass on the old rule, so it guards nothing new), ranged range (tie between two distance-4 dummies, fails on the old rule, good), re-pick on death (passes on the old rule too, and does not check the second pick is random/valid beyond "different"), determinism. There is no test that a unit re-picks when its target leaves reach (knockback, move) or becomes stealthed, which is the exact new keep-condition (`canBeAttacked` plus reach). Stealth test at `tests/mechanics.test.ts:147` predates this and does not exercise re-pick of a held target.
**Why it matters**: The keep/re-pick condition in `act()` is the core new branching logic and half of it (stealth, out of reach) is unverified; a regression to the old `hidden`-only check would pass.
**Suggested fix**: Add a case with a held target that casts stealth (or is knocked back) and assert the attacker's next attack targets a different enemy; and update the spec checklist or the AC.

### 🟡 Turret test now depends on a seed search, `tests/mechanics.test.ts:216-230`

**Problem**: The test scans seeds 1..10 for one where a turret survives, then asserts on that battle. It is not hiding a regression (the assertions on never-moving, attacking, builder death are preserved), but it ties the test to the RNG sequence: any later change to draw order may leave no seed in 1..10, failing with a confusing `toBeDefined` error. The first expectation (`seed` defined) also silently weakens if the fixture changes.
**Why it matters**: Fragile test; future unrelated RNG changes will break it.
**Suggested fix**: Make the fixture deterministic (for example enemies that cannot reach the turrets, or turrets placed out of enemy reach), instead of searching seeds.

### 🟡 `range` vs spec wording for melee units with range mods, `src/core/battle/simulate.ts:557`

**Problem**: AC-1 says "within 1 cell for melee"; the code uses `u.stats.range`. With default config this is identical, because `meleeLocked` (line 263) keeps melee range at base when `rangeModsAffectMelee` is false. With `rangeModsAffectMelee: true`, a melee unit with a range mod reaches and picks within the modded range, which is consistent with `inRange` in `act()` and with `attack()` (`ranged = range > 1`, so it also becomes a projectile attacker). That is coherent behavior, but it contradicts the literal spec text and is untested.
**Why it matters**: Spec and code disagree on a configurable path.
**Suggested fix**: Reword AC-1 to "within its attack range (1 for melee unless range mods apply to melee)".

## Nits

- ⚪ `src/core/battle/simulate.ts:559`, `reach.sort(...)` is redundant (`this.units` is already in uid order) and mutates in place; harmless, but a comment or removal would avoid suggesting order matters elsewhere.
- ⚪ `src/core/battle/simulate.ts:957`, the stealth effect still clears `o.target` for enemies; now redundant with `canBeAttacked` in `act()`, though harmless (and still used by anything reading `target` before the next act).
- ⚪ `docs/specs/0003-target-selection.md:4`, status is "In Progress" while the build plan is fully checked.

## Other places checked (no issue found)

- Ability `currentTarget` steps: `act()` always refreshes `u.target` before `cast()`, so the selector sees a valid target. `select` filtering of `pick()` still uses `hidden`, consistent with `canBeAttacked` (alive is covered by `enemiesOf`).
- Taunt: still overrides first; after expiry the taunter is kept as a sticky target if alive and in reach (reasonable). A taunter that becomes stealthed is still forced (pre-existing).
- Charge/dash: `chargeStep` returns before targeting; `dash` sets `u.target` to a target that may be out of reach, and the next `act()` re-picks (same as the old behavior, which re-picked via nearestEnemy). Arrival sets `u.target = c.target`, which is within reach (cheb <= 1) for melee.
- Mid-swing / mid-move: `act()` returns early while `busyUntil` is in the future, so no retarget happens during a swing or step; pending hits already carry their own target. The next act after recovery re-checks reach, so "leaves reach" is handled one tick late at worst, as before.
- Non-moving units (turrets): with nobody in reach the target is the nearest enemy and the unit returns at the `moveSpeed <= 0` guard; once an enemy enters reach the held far target fails the reach check and a random in-reach pick happens. Correct.
- Walking uses `pathStep` toward any live enemy in range (including stealthed ones), not toward `u.target`; pre-existing, unchanged.
- RNG: one `rng.pick` draw per re-pick with 2+ candidates, in `act()` order (uid order per tick); deterministic, no Math.random. Draw order shifts every battle once, as the spec states.

## Strengths

- `canBeAttacked` is a single choke point used by both keep-check, `pickTarget` and `nearestEnemy`.
- No RNG draw when there is no choice, keeping streams stable and cheap.
- The random/sticky tests loop over seeds and assert both stickiness and variety, so they do fail on the old nearest-first rule.
- Balance impact measured and recorded.

## Test coverage

Configured (vitest, 238 passing). Covered: random pick plus stickiness, ranged reach, determinism, re-pick after death (weakly), summon shutdown for both winner and loser sides. Not covered: re-pick when the held target is stealthed or leaves reach, taunt interplay with the new keep rule, `rangeModsAffectMelee: true`.

## Resolution (2026-11-28, same day)

- **Major (summon shutdown):** not part of this change. Another session edited `simulate.ts` and
  `mechanics.test.ts` in the same worktree while this work was in progress, and the commit swept those
  edits in. The commit was rebuilt with only the targeting change (`bcdf1af`); the summon shutdown edits
  are left uncommitted in the working tree for their owner, untouched.
- **Tests:** `tests/targeting.test.ts` adds re-picking when the target turns invisible (stealth) and when it
  is shoved out of reach, each asserting the unit keeps its target until then.
- **Turret test seed search:** kept. A fixed seed is just as tied to the RNG order as searching ten seeds,
  and the search keeps working if a later change shifts the draws; it fails loudly if no seed fits.
- **Range modifiers:** AC-1 now says reach is the attack range in cells, range modifiers included (the same
  reach `attack()` uses).
- **Nits:** the redundant sort is gone (`this.units` is in uid order, noted in a comment); the stealth
  effect still clears enemies' `target` (harmless, keeps anything that reads `target` before the next
  `act()` honest); spec accepted.
