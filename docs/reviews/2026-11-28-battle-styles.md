# Review, raz-modex/main (battle styles, spec 0008), 2026-11-28

**Reviewed by**: Sonnet 5.5 review subagent (author on a different session)
**Scope**: about 225 files (204 character files plus 21 others and the spec folder), uncommitted, battle styles hunks only (the shop redesign and summon shutdown work in the same tree were excluded)
**Verdict**: Approve with nits

## Summary

Replaces `role` with `styles` (dps, tank, support, disabler, summoner) end to end: types, content check, 204 character files, display text, `StyleTags`, library filter and sort, tools, tests and docs. The character swap is mechanical and clean: 203 files changed exactly one line, the old roles map as the spec says (52 caster, 59 fighter, 52 marksman, 1 turret to dps = 164; 39 tank to tank), and no `role` references remain except the unrelated `PassiveDef.role`. All nine ACs read as met in code. No blockers or majors; the findings are test brittleness and missing coverage of the new UI logic.

## Minor

### 🟡 Ninja weight check now depends on hand-edited styles, `tests/looks.test.ts:84`

**Problem**: The spec says the look tests must not depend on styles, so the designer's hand pass cannot break them. The grouping tests follow that, but the weight check selects melee ninjas with `styles[0] === 'dps'`. The deviation from "by range" is justified (the oni warden line is a heavy melee tank), but the selector is now a proxy for "light blade ninja" that the designer controls.
**Why it matters**: When the hand pass retags a light ninja as Binder or Mender, it silently leaves the check, and `ninjaBlades.length > 0` still passes with one unit left. The test then guards less than it says. The same holds for the `styles[0] === 'tank'` versus `'dps'` average, though that one is spec-sanctioned and statistical.
**Suggested fix**: Select by something the design does not retag (explicit ids of the quick ninja line, or the evolution line root), or assert a minimum count so shrinkage is noticed.

### 🟡 No automated coverage for the new UI logic, `src/ui/screens/Library.tsx:92`, `src/ui/components/Tip.tsx:27`

**Problem**: The library style filter (`styles.includes`), the sort with `mainStyle`, `StyleTags`, and the Tip "innermost wins" WeakSet behaviour have no test. Verification was by hand in the running app (verify.md). Content and test-unit logic are well covered; this part is not.
**Why it matters**: The Tip change is global (every tooltip in the game goes through it) and the sort and filter predicates are pure. A regression in nested tooltip precedence or the style sort would not be caught by `npm run check`.
**Suggested fix**: Pull the library filter and sort comparator into a small pure function and unit test it (style filter narrows, "All" lists all, sort order stars then rarity then faction then main style then name). If the repo has no component test setup, a short note in verify.md that the Tip behaviour is manual-only is enough.

### 🟡 Turning test picks the first melee ninja in object order, `tests/turning.test.ts:73`

**Problem**: The comment says "a quick ninja", but `melee((u) => u.faction === 'ninjas')` takes whatever melee player ninja `Object.values` yields first. The spec asked for exactly this (faction and `range === 1`), so it is on spec, but the old `role === 'fighter'` guard that excluded tank-built ninjas is gone.
**Why it matters**: Reordering or adding a heavy melee ninja ahead of the others makes the "light units turn faster" assertion flip for reasons unrelated to turning.
**Suggested fix**: Name the ninja by id, as the knight and squire already are.

## Nits

- ⚪ `src/ui/components/info.tsx:135`, the inner `<span key={s}>` has a redundant key (the keyed element is the outer `Tip` or the span when `tip` is false, the inner key only matters in the second case); harmless.
- ⚪ `src/ui/components/info.tsx:215`, `UnitTooltip` defaults `inline` to false, so a future inline use silently loses style hints; the doc comment explains it, a named `tipsOn` style prop might read clearer than coupling `tip={inline}`.
- ⚪ `src/core/content.ts:93`, an unknown style written twice reports "unknown style" twice (once per occurrence); acceptable, the AC-3 messages match exactly.
- ⚪ `docs/GRAPHICS.md:43`, "weight set in each character file's looks" is accurate but reads awkwardly after "weight from role and body".

## Strengths

- Mechanical swap done safely: 203 one line changes, the mapping checks out by count, `define.ts` documents the "first style is the main job" rule where authors will see it.
- The content check validates at runtime, not only by type, with exactly the AC-3 and AC-4 messages, and `content.test.ts` covers each message, the "evolution may change styles" case and the faction-only rule.
- The Tip fix (WeakSet, no `stopPropagation`) is a sound reading of the problem: the 3D board's hover still sees the event, and the unmount-hides-tooltip trap is handled and documented at `StyleTags` and `UnitTooltip`. Both unspecced deviations are justified.
- Old role leftovers are fully removed (`UnitRole`, `roleLabel`, `.role-tag`, `art/role.ts`), `PassiveDef.role` correctly kept, and `core` stays UI free (only a constant array added to `defs.ts`).
- AC-8 evidence (seeded battle hash before and after) matches the "labels only" claim; no engine files are touched by this feature.

## Test coverage

Content and look logic are well covered: valid styles for every unit, each rejection message, evolution rules, look grouping by faction and pool, test helpers and the inline mechanics unit moved to `styles`. Not covered: library filter and sort, `StyleTags` rendering, and the Tip precedence change (see the second minor). The hand edited styles will make `looks.test.ts` weight assertions drift (first minor).
