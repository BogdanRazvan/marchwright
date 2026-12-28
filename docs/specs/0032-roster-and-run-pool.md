# 0032 · The run pool: 4 or 5 factions a game

**Date**: 2026-12-01, updated 2026-12-13
**Status**: Accepted
**Authorized by**: raz-modex, in chat (2026-11-30 to 2026-12-01: "at least 10 factions, but 4 or 5 in
one game"; "4 units / faction available each game"; "an exact number of common, rare, unique and
legendary units each game"; "if the selected factions could not possibly match the requested number
then just add another faction"). 2026-12-13: "go ahead, take all the recommendations" (the seven open
calls below are now decisions).

## Summary

Each run now picks 5 of the factions (4 while 5 or fewer are unlocked) and about 4 lines from each,
20 lines in all, with an exact number per rarity. Only those lines can join you: the shop and every
other way of gaining a unit draw from them. With 63 lines in one shop a common shows up about once in
ten shops and merging to 2 stars barely happens; with 20 lines it shows up about 2.6 times as often.
Factions keep their own sizes and rarity mixes; only the run's pool has exact counts. Enemies keep
their act's own pools.

## Context

The shop offers every 1 star line in the game: 63 of them across 10 factions (21 common, 19 rare, 11
unique, 12 legendary). A unit merges to 2 stars at 3 copies and to 3 stars at 9. On floor 12 one given
common is in a 5 unit offer about 11% of the time, so 3 copies take about 30 shops, more than an act
holds. In 300 bot runs (2026-12-13), runs that died on floor 15 or later in act 1 had 7.7 units at 1
star, 1.3 at 2 stars and none at 3 stars on the board, about 20 gold of units, while the enemy budget
there is 28 to 40 with up to 7 evolved units and 3 at 3 stars. A playtest board on floor 20 (six 1 star
Sultanate units and one 2 star) faced a team worth about three times as much.

Faction bonuses suffer the same way: in 400 bot runs the Sultanate and Legion bonuses were active in 5
runs or fewer. Each faction added since spec 0032 was first written thinned the shop further.

Bonuses also count distinct unit IDs today, so a 1 star and a 2 star of the same line count as two
members. With about 4 lines of a faction in a game that inflates every bonus.

Not deciding means every new faction keeps making runs worse, and enemy star caps stay tuned against
boards players cannot build.

## Requirements

**User stories**:

- As a player, I want the shop to offer the same units often enough that I can merge them, so that a
  late act board can reach 2 and 3 stars.
- As a player, I want each run to feature a different handful of factions, so that runs feel different
  and the bonuses of the factions in play are reachable.
- As the designer, I want the sim to report results per faction in the pool, so that I can see which
  factions drag a run down.

**Acceptance criteria**:

- **AC-1**: A new run draws its pool from its seed: 5 factions when 6 or more factions are unlocked,
  else 4, and exactly 8 common, 6 rare, 4 unique and 2 legendary lines (4 factions: 6, 5, 3, 2). The
  same seed always gives the same pool.
- **AC-2**: When the chosen factions together hold too few lines of some rarity, the draw adds another
  unlocked faction until every rarity can be filled. Every chosen faction gets at least as many lines
  as its lowest bonus threshold needs, so at least one of its bonus levels is reachable.
- **AC-3**: Every class has either 0 or at least 2 lines in the pool, in at least 99% of 2000 seeds.
  The draw never blocks a run: after its tries it keeps the last draw.
- **AC-4**: Every way of gaining a unit gives only lines from the run's pool: recruit offers and
  rerolls, the inn, event `randomUnit`, the prisoner, the hoard, quest reward `recruit` and `randomUnit`, event `recruit` choices, the
  memory and auction minigames, the siege prize, and what a band offers. The fallbacks in
  _Feature design_ apply when a filter leaves nothing.
- **AC-5**: Faction and class bonuses count distinct lines: a 1 star and a 2 star of the same line
  on the board count once.
- **AC-6**: The run save carries the pool; `RUN_STATE_VERSION` goes from 23 to 24, an older save is
  dropped with the existing outdated notice, and a save whose pool names a unit or faction missing
  from content is rejected.
- **AC-7**: The top bar shows the run's factions (each faction's mark, its name on hover), and the
  Library has an "In this run" filter that is on by default during a run.
- **AC-8**: `npm run sim` prints, per faction, how many runs had it in the pool and their win rate
  (the existing `victory` outcome), plus the average number of 2 star and 3 star units on the final
  board (units in board slots only).
- **AC-9**: After the change, enemy budgets and star caps are retuned so each act's survival stays at
  its target (act 1 47%, act 2 55%, act 3 65%, each within 3 points), with before and after numbers in
  `docs/PLAN.md`, and `npm run match-model` rerun.

## Options considered

### Option 1: Per run pool of factions and lines (this spec's plan)

Draw 4 or 5 factions and about 20 lines per run; everything that gives you a unit draws from them.

**Pros**:

- Fixes the root cause (too many lines in one shop) and keeps working as factions are added.
- Runs differ by which factions are in play, which is the variety the roster was built for.
- Spec 0032 already records this as the agreed direction.

**Cons**:

- A run can lack the faction you wanted to play.
- Touches every site that gives a unit, and needs a save version bump.
- Balance moves a lot: every budget and star cap was tuned against the thin shop.

### Option 2: Shop leans toward units you already own

Keep the whole roster in the shop, but weight one or two offer slots toward lines on your board or
bench.

**Pros**:

- Small change in one function; no save change.
- Every faction stays available every run.

**Cons**:

- Hides the problem: the first copies are still rare, and new factions keep thinning the rest of
  the shop.
- Makes the shop feel rigged toward your current board; less variety between runs.

### Option 3: Lower enemy star caps to what boards reach

Cut `evolvedCap` and `threeStarCap` and put the difficulty into budgets and stats.

**Pros**:

- Pure data change, quick to tune.

**Cons**:

- Merging stays rare, so the star system and evolutions barely matter.
- Does nothing for faction bonuses being out of reach.

## Decision

**Chosen option**: Option 1: Per run pool of factions and lines.

Each run draws a seeded pool of 4 or 5 factions and an exact number of lines per rarity; all unit
gains come from it, bonuses count lines, and enemies keep their act pools.

### Decided in this update (the seven open calls, all taken as recommended)

1. **4 factions while 5 or fewer are unlocked, else 5.** Built into the draw now; with today's 10
   unlocked factions every run uses 5.
2. **Enemies come from unlocked factions only, not only the run's.** (Changed 2026-12-13 by raz-modex:
   "the enemies you are fighting don't have to be from those you get to pick for that run, but you only
   get to fight enemies you have unlocked"; this replaces the earlier "locked factions may appear as
   enemies".) Enemies keep each act's curated `enemyPool`, `elitePool` and boss escort, filtered to
   unlocked factions; they do not draw from the run pool. A filter that would leave a list empty keeps
   it whole (the unlock spec must make sure each act has unlocked enemies). The act's boss unit itself
   stays.
3. **Bonuses count lines, not unit IDs.**
4. **Class guarantee**: every class has 0 or at least 2 lines in the pool.
5. **Exact counts**: 5 factions: 8 common, 6 rare, 4 unique, 2 legendary; 4 factions: 6, 5, 3, 2.
6. **Build the draw now**, before unlocks and special factions exist.
7. **A newly unlocked faction is guaranteed in the next run.** Recorded here, built with the unlock
   spec (there are no unlocks yet).

### Decided earlier, built later (separate specs)

- **Roster**: at least 10 regular factions plus 2 special factions; factions differ in size; the
  rarity mix per faction (about 35% common, 30% rare, 20% unique, 15% legendary) is a guideline, not
  enforced.
- **Unlocks**: 5 factions unlocked at the start, one per first act clear (3), the last 2 from
  achievements; kept in a profile save beside the run save. Until that exists, a faction counts as
  unlocked when it has an unlocked 1 star player line (all 10 today).
- **Special factions**: one of two in every game, design open. The draw adds one when they exist.
- **Faction bonus shapes**: wide open; the draw only checks that one level is reachable.

## Rationale

The forces in Context point at the shop's size, not at the enemy curve or at luck. Option 3 treats a
symptom and leaves the star system pointless. Option 2 helps the second copy but not the first, and
the next faction undoes it. Option 1 cuts the number of lines per shop from 63 to 20, which is what
makes copies findable, and it scales: adding the eleventh faction changes nothing about a single run.

Enemies keep their act pools because the acts are themed (act 3 is the Frozen North) and because call
2 already accepts enemies from outside your factions. What the enemy must match is your power, and AC-9
retunes that.

Counting lines (call 3) belongs in the same change: with 4 lines of a faction per run, a 1 star and a
2 star of one line counting twice would make bonuses cheap, and the retune in AC-9 should measure the
final rules once.

## Feature design

**Data model sketch**:

- `RunState.pool: RunPool` (required; new in version 24).
- `RunPool = { readonly factions: readonly TraitId[]; readonly lines: readonly UnitId[] }`. `lines`
  holds the 1 star unit ID of each line, sorted; `factions` is sorted.
- `ContentIndex.lineRoot: ReadonlyMap<UnitId, UnitId>`: every player unit to its line's 1 star ID,
  built once by walking `evolvesInto` backwards. Built in `buildContentIndex`. (The name `lineOf` is
  taken: `src/ui/hoverLine.ts` exports the whole line as a set.) A new content check: a unit has at most
  one parent (no two units evolve into the same one), so the walk is well defined.
- Config `run.pool` in `src/content/config.ts`:
  `{ counts: { 5: [9, 7, 4, 2], 4: [6, 5, 3, 2] }, fiveFrom: 6, tries: 50 }` (22 lines since 2026-12-28, was 20: a line owned at 3★ leaves the offers)
  (`fiveFrom`: unlocked factions needed for 5 factions a game).

**The draw** (`drawRunPool(ctx, seed)` in a new `src/core/run/pool.ts`, pure, its own `Rng` from
`hashSeed(seed, 'pool')` so no existing stream shifts):

1. Unlocked factions = factions with at least one unlocked 1 star player line. `n` = 5 if their count
   is at least `fiveFrom`, else 4. Shuffle them; take the first `n`.
2. Feasibility: for every rarity, the chosen factions' lines of that rarity are at least its count,
   and the sum over chosen factions of min(its minimum, its line count) is at most the total count (20
   or 16). While not, add the next faction from the shuffled order. If every faction is in and it still
   fails, throw a content error (a test rules this out).
3. Minimums: take the chosen factions from the highest minimum to the lowest (ties in shuffled order);
   draw each one's minimum lines (the lowest `count` among its trait thresholds, `exactly` ones
   included; 1 if it has no thresholds) from its own lines, only from rarities with count left.
4. Fill: per rarity, shuffle the chosen factions' remaining lines and take what the count still needs.
5. Retry: if a faction is under its minimum, a rarity is not filled, or some class has exactly 1 line,
   redo steps 3 and 4 with the next random values, up to `tries` times. After that, a draw that meets
   the counts and minimums but fails only the class check is kept; one that misses a count or minimum
   throws a content error (the 2000 seed test rules this out).

`newRun` calls it and stores the result. A shuffled faction that fails feasibility is still in the
pool after step 2 (it was added, not swapped).

**Where the pool applies**: `playerUnitPool(ctx, only)` takes an optional `lines` filter in `only`, and
each site passes `s.pool.lines`. `rollUnitOffer` and its `rollRarity` take that filter too, so a rarity
counts as available only when the run pool has a line of it; `prizeBaseRarity` gets the run state for
the same reason.

| Site                                                                 | File                                           | With the run pool                                                                                                                                                                                                                    | Fallback when the filter is empty                                                |
| -------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Recruit offers, rerolls                                              | `run.ts` `rollRecruitOffers`                   | yes                                                                                                                                                                                                                                  | existing: a dry rarity takes any pool line                                       |
| Inn units                                                            | `offers.ts` `rollInn`                          | yes                                                                                                                                                                                                                                  | same as offers                                                                   |
| Event `randomUnit` (cost, trait)                                     | `run.ts` `applyOutcome`                        | yes                                                                                                                                                                                                                                  | drop the trait, keep the cost; still empty: pay gold as today                    |
| Event `recruit` of a fixed unit (e.g. `siege_camp` gives `ballista`) | `run.ts` `eventChoices`                        | yes                                                                                                                                                                                                                                  | the choice is dropped when its unit's line is not in the pool                    |
| Prisoner                                                             | `places.ts` `rollPrisoner`                     | yes                                                                                                                                                                                                                                  | same as offers                                                                   |
| Hoard unit prize                                                     | `places.ts`                                    | yes                                                                                                                                                                                                                                  | gold prize, as today                                                             |
| Quest reward `recruit` / `randomUnit`                                | `places.ts` `questRewards`                     | yes                                                                                                                                                                                                                                  | nothing, as today (`break`)                                                      |
| Memory and auction minigames                                         | `minigames/panel.ts`, `auction.ts`             | yes                                                                                                                                                                                                                                  | same as offers                                                                   |
| Siege prize                                                          | `siege.ts` `rollSiegePrize`, `prizeBaseRarity` | yes                                                                                                                                                                                                                                  | nearest rarity with a pool line, as today                                        |
| Bands                                                                | `places.ts` `rollBand`                         | joining bands whose faction is in the pool, and the trade bands (`faction: null`), are eligible; only the band's offer list (`members` for join, `trades` for trade) is filtered to pool lines; the band's fighters are not filtered | no eligible band: any band; the filter empties the offer: keep the original list |
| Fighting Pit                                                         | `minigames/pit.ts`                             | **no**, unlocked factions only (decided 2026-12-13)                                                                                                                                                                                  | fighters are temporary and `npm run pit` is tuned on it                          |
| Traveler fight event (a hire, kept after a win since 2026-12-28)     | `fightEvents.ts` `travelerPool`                | **no**, whole roster                                                                                                                                                                                                                 | not needed                                                                       |
| Enemies, elites, boss escorts, guards, band fighters                 | `enemies.ts`, `places.ts`                      | **no**, act pools filtered to unlocked factions                                                                                                                                                                                      | a filter that empties a list keeps it whole                                      |

**Bonus counting**: `teamTraits` counts distinct `lineRoot(def)` instead of distinct IDs; summons stay
excluded. `TraitThreshold.count`'s comment changes to "distinct lines". The bot's `boardValue` and
every tool that calls `teamTraits` follow automatically, enemies in battle included (`simulate.ts`).
Player text that says "distinct units" changes to "distinct lines": `src/ui/components/info.tsx`,
`src/ui/screens/FactionLibrary.tsx`, the comment at the top of `src/content/traits.ts`. `countOnBoard`
(`places.ts`, for `factionOnBoard` requirements) keeps counting units; it is a requirement, not a bonus.

**Value sourcing**:

| Action           | Value                    | Source                                                                               |
| ---------------- | ------------------------ | ------------------------------------------------------------------------------------ |
| Draw             | which factions, how many | unlocked lines in content, `run.pool.fiveFrom`, the seed                             |
| Draw             | lines per rarity         | `run.pool.counts`                                                                    |
| Draw             | a faction's minimum      | lowest threshold `count` in `src/content/traits.ts`                                  |
| Draw             | classes                  | `UnitDef.class`                                                                      |
| Offers and gains | candidates               | `RunState.pool.lines`                                                                |
| Bonus count      | a unit's line            | `ContentIndex.lineRoot`                                                              |
| Top bar          | marks and names          | `RunState.pool.factions`, `FACTION_LOOKS`, trait names                               |
| Library filter   | in this run              | `RunState.pool.lines` mapped through `lineRoot`                                      |
| Sim report       | per faction rows         | `final.pool.factions`; the existing `victory` outcome; stars of units in board slots |

**Key invariants**:

- `pool.lines` holds only unlocked 1 star player lines of factions in `pool.factions`; per rarity it
  matches the count table exactly.
- No unit gain outside the Fighting Pit and the traveler hire gives a line outside `pool.lines`, except
  a band offer whose filter came up empty (fallback above).
- `loadSave` rejects a save (reason `'pool'`) when any ID in `pool.lines` or `pool.factions` is missing
  from content.
- `src/core` stays pure: the draw uses the seeded `Rng` only.

**Security model**: none (single player, local save).

**Critical test scenarios** (`tests/runPool.test.ts` unless noted):

- Same seed, same pool; 2000 seeds all meet the exact counts and the minimums, verifies **AC-1**, **AC-2**.
- A content stub with a faction short on commons makes the draw add a faction, verifies **AC-2**.
- A content stub with 5 unlocked factions gives 4 factions and the 4 faction counts, verifies **AC-1**.
- Class guarantee holds in at least 99% of 2000 seeds, verifies **AC-3**.
- 300 seeds of recruit offers, rerolls, prisoners, inns, event `randomUnit`, event `recruit` choices,
  quest rewards, bands and siege prizes only give pool lines, verifies **AC-4**.
- A board with Bearsark (1 star) and Berserker (its 2 star) counts 1 Northman, verifies **AC-5**.
- A version 23 save loads as outdated; a save whose pool names a missing unit is rejected, verifies
  **AC-6**.
- Top bar and Library filter render the pool (component test), verifies **AC-7**.

## Build plan

No build approach is recorded for the project; ordered as thin end to end slices (tracer bullet),
each ending with `npm run check` green and a commit.

1. `lineRoot` in the content index and the one parent content check; `teamTraits` counts lines; the
   "distinct lines" text in `info.tsx`, `FactionLibrary.tsx`, `traits.ts` and the threshold comment; fix
   tests that assumed ID counting; rerun `factions` and `pit` and record before and after in
   `docs/PLAN.md` (enemies count lines too), satisfies **AC-5**.
2. Config `run.pool`, `src/core/run/pool.ts` with `drawRunPool`, `RunState.pool`, version 24, `newRun`
   stores it; tests for counts, minimums, added faction, class check, determinism, outdated save,
   satisfies **AC-1**, **AC-2**, **AC-3**, **AC-6**.
3. The `lines` filter in `playerUnitPool`, `rollUnitOffer` and `rollRarity`; switch recruit offers,
   rerolls and the inn, satisfies **AC-4**.
4. Switch the other gains (event `randomUnit`, event `recruit` choices, prisoner, hoard, quest rewards,
   memory, auction, siege prize and `prizeBaseRarity`, bands) with their fallbacks; the 300 seed leak
   test, satisfies **AC-4**.
5. `npm run sim`: per faction rows and average 2 and 3 star counts on the final board, satisfies
   **AC-8**.
6. UI: the run's faction marks in `TopBar.tsx` with names on hover; "In this run" filter in the
   Library, on by default in a run, applied to player units only (not the foes list); ink on paper
   tokens (spec 0085), satisfies **AC-7**.
7. Balance: `sim -- --runs 500`, `factions`, `comps` before step 1 and after step 5; retune act budgets
   and star caps to the survival targets; record both in `docs/PLAN.md`; run `npm run match-model`,
   satisfies **AC-9**.

## Consequences

**Positive**:

- Merging becomes reachable; enemy star caps stop assuming boards nobody can build.
- Each run has a different cast; faction bonuses of the factions in play are reachable.
- Adding a faction no longer makes runs harder.

**Negative / tradeoffs**:

- A player cannot plan around a favourite faction; it is in about half the runs (5 of 10).
- Old saves are dropped (version 24), as with every save change so far.
- Bonuses get harder through line counting, and the shop gets richer through the pool; the balance
  shift is large and needs the AC-9 retune before the numbers mean anything.
- Bands can still bring a line from outside the pool when no band matches your factions.
- Line counting also weakens enemy boards that hold a 1 star and a 2 star of one line, so the AC-9
  retune measures that as well as the richer shop.

**Neutral**:

- The balance tools that measure content (`factions`, `power`, `stars`, `comps`, `items`,
  `evolutions`, `pit`) keep using the whole roster.
- The Testing area and the Library (with the filter off) still show every unit.

## Follow-up

- [ ] Spec the unlocks: profile save, 5 starting factions, one per first act clear, 2 from
      achievements, and call 7 (a new unlock is in the next run).
- [ ] Spec the two special factions; the draw adds one per run when they exist.
- [ ] A balance report of each faction's rarity mix against the guideline (flag only).
- [ ] After AC-9, check whether 3 star units reach about 30 to 50% of winning final boards; if far
      off, revisit the per rarity counts.
