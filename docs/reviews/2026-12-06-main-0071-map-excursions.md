# Review, main (e6df615..3e5fc3b), 2026-12-06

**Reviewed by**: Sonnet 5.5 (author on same family; fresh context)
**Scope**: 27 files, commit range e6df615..3e5fc3b on main (uncommitted tree ignored)
**Verdict**: Approve with nits

## Summary
Adds excursion gates (dead end spurs off lanes) and fogged site maps inside `map.nodes`, with run actions `scoutSite`/`leaveSite`, lord item, save checks, bot rule, UI view and sim record. Core is pure, rolls on its own seeded stream (act layouts stay identical per seed), data lives in `src/content/sites.ts`, and the readers that mean "the act map" were switched to `actNodes`. No blockers or majors found; the issues are clock inconsistencies for site places, thin save validation and two UI gaps.

## Minor
### 🟡 Walking a site place drops watchtower sightings of act places, `src/core/run/places.ts:686`
**Problem**: `takeScouted` deletes every `scouted` entry whose floor is `<=` the entered place's floor. A site place has floor gate+depth, so entering it discards sightings of act places on floors gate+1..gate+depth that a watchtower showed earlier.
**Why it matters**: A watchtower's information is lost just by visiting a site, though the march did not move (AC-5 intent: the march clock stays on the gate).
**Suggested fix**: In `enterNode`, for a site place, skip the sweep (or use the gate's floor via `marchFloor`) and only consume the place's own entry.

### 🟡 Wound clock and loss stats mix site floor and gate floor, `src/core/run/run.ts:866` (also `:823`)
**Problem**: A duel lost inside a site sets `u.wounded = node.floor + woundFloors` using the site place's floor, while healing reads `marchFloor` (the gate's floor). `healthLostByFloor[node.floor]` also books site losses on floors the march never reached.
**Why it matters**: A unit wounded at depth d stays wounded d floors longer than the same duel on the act map; per-floor stats skew.
**Suggested fix**: Use `marchFloor(s, node.floor)` in the wound line; decide and document whether stats should use the gate floor.

### 🟡 Lord's win keeps elite gold, spec says "in place of the elite's usual reward", `src/core/run/run.ts:744`
**Problem**: AC-4 reads as replacing the elite reward; the code replaces only the component and keeps `eliteGold` plus bonus (author's stated interpretation).
**Why it matters**: Literal spec deviation; also sim numbers depend on it.
**Suggested fix**: Ratify the interpretation in the spec (edit AC-4 wording) or drop the gold.

### 🟡 Save validation is loose for `site`, `src/core/run/save.ts:117`
**Problem**: `scouts` is only checked `>= 0` (not an integer, not capped at the act's scout count); `site.path` is not checked as a connected walk from `first`; a phase on a site place with `site: null` passes.
**Why it matters**: A hand edited or corrupted save can give extra fog or a site state `choices` was never meant to see. Low impact (local, single player).
**Suggested fix**: Check integer and `<= def.scouts`, first path entry in `first`, each step in the previous place's `next`.

### 🟡 No "you are here" inside a site, `src/ui/screens/SiteView.tsx:96`
**Problem**: The place you stand on is only styled as walked (`done`/raised), same as every earlier step; nothing marks the current one by shape or text. AC-12 says nothing relies on colour alone.
**Why it matters**: After a few steps (or after a fight/event returns you to the view) the position is only inferable from which places are open.
**Suggested fix**: Add the act map's here marker (or a "Here" tag like "Way in"/"Lord") to the last `site.path` place.

### 🟡 Spur road to a taken gate is faint, `src/ui/screens/MapScreen.tsx` (roadState)
**Problem**: Per the author's runtime note, the spur draws faint once its gate is taken. The gate has the `Taken` mark, but the road reads as an unexplored dead end.
**Why it matters**: Cosmetic; the taken state is still stated by mark and tooltip.
**Suggested fix**: Treat a spur into a taken gate as walked in `roadState`.

## Nits
- ⚪ `src/core/map/sites.ts:~140`, `rng.shuffle([0, 1, 2])` and `mid` hard code 3 rows; derive from `SITE_ROWS`.
- ⚪ `src/core/run/sites.ts:~81`, `let tier = 1 + bonus` hard codes the elite component tier `1` that `run.ts` also hard codes; share one constant.
- ⚪ `src/tools/bot.ts:~250`, `inside[0]` always takes the first road; fine for the lord-bound bot but note it biases to the lowest row.
- ⚪ `src/ui/format.ts:~358`, `WORDS` caps at "four"; larger `lordTierBonus` falls back to digits (acceptable, data driven).
- ⚪ `docs/specs/0071-map-excursions.md`, Status still "In Progress" and AC-1 says gates roll "on the `map` stream" while Decision says a derived stream; align the wording.

## Strengths
- Act layouts stay byte identical per seed: gates and sites roll on a separate seeded stream, and spur placement honours the claim grid including multi-row road cells and crossing checks.
- `actNodes`, `choices`, `marchFloor` and `siteEvents` keep the "skip site places" and "read the gate" rules in single helpers; `shiftMap` correctly remaps site ids, gates and `SiteDef`.
- Sim before/after recorded in PLAN.md with the AC-13 limit checked; save version bumped.

## Test coverage
`tests/sites.test.ts` (generation over seeds) and `tests/excursions.test.ts` (enter, fog, scout, leave, lord, save, loss) cover the main branches. Not covered: the watchtower interaction, duel wounds inside a site, and the malformed-save cases above.
