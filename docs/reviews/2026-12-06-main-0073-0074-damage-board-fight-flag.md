# Review, main (565cb89..HEAD, specs 0073 and 0074), 2026-12-06

**Reviewed by**: Sonnet 5.5 (author on same family, fresh session)
**Scope**: 14 files, commit range on main (other session's map and arena files excluded)
**Verdict**: Approve with nits

## Summary
Spec 0073 adds `byType` to `battleMeter` and rebuilds the damage board as a right rail with a Yours/Enemy switch and folded summons. Spec 0074 replaces the prepare corner with a Fight flag, a clash handoff, a gold pill and a "+1" slot chip. Typecheck, lint and `tests/meter.test.ts` pass. No correctness blockers; the findings are small timing, size and coverage issues.

## Minor
### 🟡 Text under 16 design px, `src/ui/styles.css` (damage-meter rules, about 5440-5560 and `.lp-slot .gold-amt`)
**Problem**: `.dm-legend` and `.dm-sub` are 12px, `.dm-link` 13px, the slot chip gold 14px. The project rule is no body text under 16px so it reads at 1280x720 (12px design becomes 8px there). The old board used 13px, so this is not new, but the rebuild was the moment to fix it.
**Why it matters**: the numbers the board exists to show (took, healed, legend) are the least readable at the common small window.
**Suggested fix**: raise these to 16px (or justify an exception in the spec) and check the rail width still fits.

### 🟡 State can change during the 380 ms clash, `src/ui/fightHandoff.ts:22-31`
**Problem**: `fightWithClash` checks nothing when the timer fires. Between the click and `startFight` the player can open an overlay, a fuse prompt (`pendingFuse`) or drag a unit, and the fight still starts. The Enter hotkey guards `!overlay && !pendingFuse`, the click path does not, and neither re-checks after the delay. `startFight` only re-checks `phase.kind === 'prepare'`.
**Why it matters**: a fight can start with a fuse choice or modal open, or mid-drag. Window is short, but Enter and click are now deferred, so it is reachable.
**Suggested fix**: re-check overlay and pendingFuse in the timer (cancel the clash class if set), or add a short input lock while `clashing`.

### 🟡 New logic untested, `tests/` (no file)
**Problem**: `byType` is well covered, but the summon folding and sort in `DamageMeter` (`lines` memo), and `fightWithClash` (guard against double call from click plus Enter on a focused flag, calm-motion path) have no test.
**Why it matters**: branching logic with a documented contract (fold at 2 or more, folded line sums) is only checked by eye.
**Suggested fix**: extract the line building into a pure function and unit test it; test `fightWithClash` with fake timers and `calmMotion` on and off.

## Nits
- ⚪ `src/ui/components/DamageMeter.tsx:22,27` and bottom: `dealt(r)` and `dealtOf(l)` do the same sum on two shapes; `dealtOf` also sits below its use. Make one helper over `byType`.
- ⚪ `src/ui/fightHandoff.ts:13` and `styles.css` `.clashing .ff-sw` (`0.38s`): CLASH_MS is duplicated in CSS; set it from a CSS variable or comment the coupling.
- ⚪ `src/ui/components/BoardEditor.tsx:598-603`: empty `<div className="pm-side left">` is kept only for layout; use a grid column instead.
- ⚪ `src/ui/components/DamageMeter.tsx` bar: `role="img"` with a label repeating the row name; the name is already read from the row.

## Strengths
- `byType` is derived from the same events as `attack`/`ability`, and the test asserts the type split sums to attack plus ability for both teams.
- Reduced motion is honoured in both JS (`calmMotion()` skips the clash) and CSS, and the clash re-entry is guarded by `clashing` and `leaving`.
- The slot chip has a proper short-of-gold state with aria-label, tooltip and disabled state; the bar has a spoken label.

## Test coverage
`battleMeter.byType` is covered for both teams, including the sum invariant. UI logic (folding, side switch, clash timing) has no test; see the Minor finding.

## Resolution (2026-12-06)
All findings fixed:
- Text: the damage board body, legend, "took" line and summons link are 16px (the rail widened to 280px); the "+1" chip price is 16px.
- Clash: `canFight()` (prepare, no overlay, no fuse choice) gates `fightWithClash` on the click and again when the clash ends; a fight no longer starts if a dialog opened meanwhile.
- Tests: `tests/fightFlag.test.ts` covers the summon folding and sort (`meterLines`, now pure in `src/ui/meterLines.ts`) and the clash (one fight per double press, overlay or fuse cancels, reduced motion skips).
- Nits: one `dealtOf` over `byType`; the CSS animation reads `--clash-ms` set from `CLASH_MS`; the empty left column div is gone (grid columns); the bar's spoken label no longer repeats the name.
