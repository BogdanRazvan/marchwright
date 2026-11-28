# Review, raz-modex/star-balance, 2026-11-28

**Reviewed by**: Claude Sonnet 5.5 (fresh reviewer; author on a different session)
**Scope**: 143 files, branch vs raz-modex/main (merge base adc14c5)
**Verdict**: Approve with nits

## Summary

Adds two measurement tools (`npm run stars`, `npm run comps`) with tests, and retunes about 120 character files, two faction traits and the late enemy budgets so evolutions are clear upgrades, healing is capped, floor 1 pairs are fair and stacked tanks stop winning. The tool code is clean, deterministic and well documented; typecheck and lint are green, and the stars, comps and pairs tests run in about 3 seconds. The data spot check found no wrong-place edits: all 19 tank shields (including Marshal) are x0.75, the per-level arrays keep length 4 and scale by 0.75, and no non-tank shield was touched. The headline issues are an unmet acceptance criterion that PLAN.md does not mention, and two guards that are thinner than the specs claim.

## Major

None.

## Minor

### 🟡 AC-6 (peer scores within ±0.30) is not met and the record is silent, `docs/PLAN.md:~375` (star balance entry), `docs/specs/0009-star-balance.md:74`

**Problem**: `npm run stars` ends with "5 peer outliers" (warded_enchanter -0.31, adept_enchanter -0.31, reinforced_engineer_bot -0.30 flagged, engineer_bot_mk_iii -0.32, armored_engineer_bot -0.31). All are Enchanter or Engineer lines, the same lines excluded from the step floor. PLAN.md reports step medians and links under the floor but not the outlier count, before or after. No test enforces AC-6, AC-4 (the +115% median) or the 0.30 band; only AC-3 is tested.
**Why it matters**: A stated acceptance criterion fails without being recorded, against the AGENTS.md rule to record before and after numbers. The outliers are narrow, but the next tuning pass will not know they are open.
**Suggested fix**: Add the outlier count, before and after, to the PLAN entry and mark AC-6 as an Assumed exception for the support-cast lines in spec 0009 (or retune those units). Optionally add a loose test for the medians, which are cheap to compute from the same `step` call.

### 🟡 The hard floors half of AC-2 is not tested, `tests/comps.test.ts:8`

**Problem**: Spec 0012 AC-2 says an all tank team also does no better on the hard floors than the best 1 to 3 tank team. `tests/comps.test.ts` checks only the head to head half; `hardFloors` is exercised only by the report script (`src/tools/comps.ts:34`).
**Why it matters**: A regression on floors 10, 12 and 14 passes `npm run check`. Current margin is thin (all tanks 42% against best mix 46%), and with 240 fights a side the sampling noise is about ±3 points, so the report check can flip on small content changes.
**Suggested fix**: Add a hard floors test with a small tolerance (like `TIE` in the stars test), or state in the spec that this half is report only. Consider more teams in `hardFloors` if it is made a gate.

### 🟡 Commit messages do not follow the repo convention, git log adc14c5..HEAD

**Problem**: AGENTS.md requires `<Change name>: <what it does>`. The branch uses `feat(stars): ...`, `feat(tanks): ...`, `fix(stars): ...`, and a spec commit `Spec 0009: ...`.
**Why it matters**: Inconsistent history with the other changes (`Farm Animals horse: ...`, `Horse look and motion: address review findings`).
**Suggested fix**: Reword before merge (for example `Star balance: ...`, `Tank stacking and shields: ...`).

### 🟡 `npm run comps` is undocumented, `README.md:30`, `AGENTS.md` Commands and Rules

**Problem**: README gained a row and a paragraph for `npm run stars` but nothing for `npm run comps`. AGENTS.md (added on this branch) lists sim, evolutions, factions in Commands and in the balance rule, with neither new tool; spec 0009 AC-11 asks for the README command table to be updated.
**Why it matters**: The next tuner will not know to run the two tools that now gate balance.
**Suggested fix**: Add both tools to the README table and the AGENTS.md Commands and balance rule.

## Nits

- ⚪ `src/tools/compPower.ts:25`, `draw` silently returns fewer than n ids if a pool is short. Pools are large today (11 tanks, 47 others at 2★ and 3★), but a 5 tank team of 4 would pass the test for the wrong reason. A throw would be safer.
- ⚪ `src/tools/compPower.ts:22`, `isTank` reads `role`; already flagged in spec 0012 for the `styles` merge. Make the merge note an explicit follow-up checkbox in the spec so it is not lost, since a wrong `isTank` makes the test pass vacuously (zero tanks, `draw` returns empty).
- ⚪ `src/tools/starPower.ts:152`, `step` bisects on a margin that is noisy near zero (16 seeds); the result is not guaranteed monotone. `TIE` handles it in the test; worth a one line comment in `step` too.
- ⚪ `src/tools/starPower.ts:60`, `FIXED_MATES` is pinned by id and falls back to a rule if a mate is under test or removed. That is a sound design, but the fallback changes the teammates for exactly those links (and for peers of the mates), so their numbers are not comparable with other links. Worth a note in the report output.
- ⚪ `src/tools/stars.ts:122`, non-null assertions (`db.units[id]!`, `peers.get(a)!`) work because of the flow but could be avoided.
- ⚪ `tests/stars.test.ts:35`, `link!` non-null after `expect(link?.base.id)`; fine, but `if (!link) throw` reads clearer.
- ⚪ Bot win rate on seeds 2000+ is 25.5% against a 25% lower bound (PLAN.md). Within the criterion, with no headroom.

## Strengths

- The measurement design is careful: traits off, fixed teammates, mirror teams with sides swapped every other seed, paired enemy seeds across tank counts in `hardFloors`, and a deterministic seeded RNG, so results reproduce.
- `src/core` stays untouched; every change is data in `src/content` plus tools, matching the purity and data-first rules. Tooltip tokens still resolve (shield and heal values are scalar or per level arrays of the same length).
- Data edits are consistent: all tank shields scaled by exactly 0.75 including per level arrays and the Bastion percentage; Mystic heal 12 to 8 applied uniformly across the line; budget array matches the spec figures.
- The comps test, pairs test and healing test each encode a real player report as a regression, and the tests stay fast.
- Known limits are written down as Assumed items and follow-ups in the specs rather than hidden (support casts skipped with `it.skip`, the rules decisions).

## Test coverage

Configured (vitest). New tools are covered by `tests/stars.test.ts` (every non-support link at the +100% floor with a 0.03 tie tolerance, plus the Crossbowmen duel), `tests/comps.test.ts` (head to head at 2★ and 3★), `tests/pairs.test.ts`, `tests/healing.test.ts`, and updated pins in `tests/items.test.ts` and `tests/templars.test.ts`. Gaps: the hard floors check, the +115% median and the ±0.30 peer band are report only; `starPower` helpers (`matesAt` fallback, `peerScores` pair cache, `median`) have no direct unit tests, though the pair cache sign logic was traced and is correct. The 21 skipped tests are the documented support cast exception. The thresholds are measured by simulation, so the tests are deterministic but sensitive to any future content change (the 2★ all tank check passes with 8 points of room, the pairs and healing checks with a few).
