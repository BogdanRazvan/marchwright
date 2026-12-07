# 0060. Lane map: three themed lanes with side branches

**Date**: 2026-12-05
**Status**: Accepted

## Summary

The act map becomes three lanes that run from the first fight to the boss. Each lane leans toward
one kind of place, links to its neighbour lane a few times, and grows one or two side branches
(risky, mystery, quest or calm) that rejoin it, so every fork is a real choice. The shared muster
places, the ravine and the plank bridges go away: musters sit on every lane, and the lanes only meet
at the boss. Floor numbers and every floor based table stay as they are.

## Context

Your playtest on 2026-12-05 (seed 2128190562) found the map gives no real choices. Today six walkers
step at most one column per floor across 7 columns and merge whenever they land on the same cell
(`walkPaths` in `src/core/map/generate.ts`). A fork usually closes again one or two floors later, and
since each place's kind is rolled on its own, both sides of a fork hold the same kinds (a watchtower
leads to two events that lead to the same elite).

Every route is also forced through one place three times per act: the single first battle, and the
two muster floors (7 and 17), which `collapseFloor` squeezes into one node. On top of that the ravine
(spec 0059 step 2) drew an empty rounded box in the middle of the map and hatched "bridge" roads that
nobody could read. Its job, keeping the two halves apart, is what lanes do by construction.

What stays fixed: acts of 22 floors, the fixed floors (1 battle, 7 muster, 10 treasure, 17 muster,
21 rest, 22 boss), +1 board slot per muster, tolls, promise marks, the gives up line, and spec 0058's
sideways, label free map.

## Requirements

**User stories**:

- As a player, I want each fork to offer places of different kinds, so the road I take changes my run.
- As a player, I want to see what a lane and a side branch lean toward before I commit, so I can plan.
- As a player, I want a risky branch to pay off with a prize I can see in advance.

**Acceptance criteria**:

- **AC-1**: Each act has exactly 3 lanes, on rows 1, 3 and 5 (of 7). Every lane has a place on every
  floor from 1 to 21. In act 1, floor 1 merges into the single first battle (`singleEntry`), which
  leads to all three lanes. Act 2 opens with three floor 1 battles, one per lane. Nothing is placed on
  rows 2 or 4 on floor 21, so the diagonal roads into the boss (row 3) cross nothing.
- **AC-2**: There is no collapsed meeting place. Every lane has its own muster on floors 7 and 17, its
  own treasure on floor 10 and its own rest on floor 21 (no choice on those floors, on purpose). All
  roads meet only at the boss. Every route still passes 2 musters per act (spec 0059 board rules
  unchanged).
- **AC-3**: Neighbour lanes (1 and 2, 2 and 3) are linked by 2 or 3 crossings per pair per act; lanes 1
  and 3 never link directly. A crossing is one road from a place on floor f to the neighbour lane's
  place on floor f + 1, legal only for f in {2, 3, 4, 5, 8, 10, 11, 12, 13, 14, 15, 18, 19} (never into
  or out of a muster, the rest floor, or into the treasure floor). Crossings of the same pair sit at
  least 2 floors apart (never the same or adjacent floors, so no X shape). Direction (toward the upper
  or lower lane) is drawn from the `map` stream; the 2 to 3 count is per pair, both directions together.
- **AC-4**: Each lane gets 1 or 2 side branches per act (rolled). A branch leaves a lane place on floor f
  ≥ 2, runs 3 or 4 places on its own row (the row next to the lane, above or below), and rejoins on
  floor f + length + 1. Every branch place is on a free floor (2 to 6, 11 to 16, 18 to 20). It rejoins
  its own lane, or with chance `rejoinNeighbour` the neighbour lane on that side. That chance is rolled
  only for a branch on row 2 or 4 (rows 0 and 6 have no neighbour) and only when the last road is a
  legal crossing under AC-3 and the pair is under its cap; otherwise it rejoins its own lane. A
  neighbour rejoin counts as a crossing of that pair.
- **AC-5**: A branch may diverge at its end: with chance `branchSplit` its last place leads to both its
  own lane and the neighbour lane (same eligibility as a neighbour rejoin, and it counts as a crossing).
  Rows have no room for a split inside a branch (lanes sit on rows 1, 3, 5), so this is the only split.
  A lane place may also open two branches at once (one up, one down), a three way fork.
- **AC-6**: The layout is a claim grid (7 rows × 22 floors): every place and every crossing claims its
  cells (a crossing f to f + 1 claims its middle row on floors f and f + 1). No cell is claimed twice
  and no two roads cross. Crossings are placed first, then branches around them, in one layout pass
  retried up to 30 times on the `map` stream; if all 30 fail, the fallback is lanes with crossings and
  no branches (a 500 seed test expects the fallback never fires).
- **AC-7**: Each lane has a theme, dealt from the 3 themes per act with no repeat: **Gilded Road**
  (shop, caravan), **Warpath** (elite, bounty, siege) and **Wilds** (event, minigame, encounter,
  watchtower, prisoner). A lane rolls from the act's `kinds` weights (their floor windows apply), with
  each theme's own `boost` on its kinds (Gilded 3, Warpath 2, Wilds 1.3 to start), quest weight 0. Over
  500 seeds each theme's kinds make up at least 35% of its lane's rolled places. Pointing at a lane
  place shows the lane's name and one line blurb in its card (not on the merged first battle or the
  boss).
- **AC-8**: Each branch has one flavour, never the one matching its lane's theme (risky not on the
  Warpath, mystery not on the Wilds, calm not on the Gilded Road; quest anywhere), and no flavour twice
  on one lane. Each flavour has a signature first place and weighted interior kinds, all within the
  act's floor windows: **risky** (signature elite; interior elite 3, bounty 1, siege 2, battle 2; last
  place a hoard; legal only when its first place is on floor 5 or later), **mystery** (signature event;
  interior event 3, minigame 3, watchtower 1, prisoner 1), **quest** (signature quest; interior event 2,
  battle 2, encounter 1; last place battle, event, shop or rest with the quest's camp mark; legal only
  with its first place on floor 3 to 15), **calm** (signature shop, or rest from floor 5; interior shop
  2, caravan 1, event 2; at most one rest). The neighbour bans (no shop after shop, no rest after rest,
  no rest on floor 20) apply inside branches and across the rejoin road. The card names the flavour.
- **AC-9**: At every fork (any place with two or more roads out, including three way forks and lane to
  crossing forks), the places the roads lead to are all of different kinds, except fixed floor places
  (crossings never enter one, so this only matters at muster exits, which are single). This pass runs
  last, after promise marks: a clash is fixed by rerolling a lane place (never a signature, hoard or
  marked place) up to 10 times, then by picking any kind not among its siblings.
- **AC-10**: A new place kind, the **hoard**, ends every risky branch. Its prize is rolled when the map
  is made and shown in its card before you march, with weights `prizeWeights`: gold (`hoard.gold` base
  plus `hoard.goldPerFloor` × act floor), a pick of `itemChoices` finished items (the act floor's item
  rarity odds plus one tier, as `rollItemOffer` does for rewards), or a free unit at `prisonerRarity`.
  A full warband gets the unit's worth in gold, as with a prisoner. Starting numbers: gold 12 + 1.5 per
  floor (so 20 on floor 5, 42 on floor 20), weights gold 4, item 3, unit 2; tuned with the sim.
- **AC-11**: Quest places appear only as the first place of a quest branch. Its camp mark is set
  directly on the branch's last place (not through `reachWithin`), and bounty or caravan promises skip
  marked places. Bounty and caravan promises still search by reach (spec 0059); one with no target
  becomes a battle, before the AC-9 pass.
- **AC-12**: The ravine and bridges are gone: no `ravine` in act data or `MapGraph`, no `bridges` on
  `MapNode`, no band or hatched road on the map, no ravine tests, no ravine checks in
  `src/core/content.ts`. `act.map.paths` is removed. Save version bumps once.
- **AC-13**: Tolls keep their rules (a toll free road from every place, none into musters or rests).
  `hoard` joins `TOLLABLE` (gold toll only; gold tolls went on 2026-12-07, so no more).
- **AC-14**: Over 500 seeds per act: every place is reachable from the start and reaches the boss; AC-1
  to AC-9 and AC-13 hold. Separation metric: for each fork, the floors until its roads can first meet
  again. Every branch fork scores at least 4; the test logs the average over all forks, which must be
  at least 3.
- **AC-15**: The bot (`src/tools/bot.ts`) ranks `hoard` near the top of `NODE_PREF` and takes a risky
  branch when its health is at least 50 and the hoard prize is gold or item. `npm run sim -- --runs
500` (full act 1 runs) is recorded before and after in `docs/PLAN.md`; the win rate moves by at most
  5 points, tuned only through `hoard` numbers, theme boosts and branch weights.
- **AC-16**: The "Gives up" line counts only what the road not taken held: for each sibling road at the
  current fork, the places reachable through it within 6 floors that are not reachable through the
  picked road, stopping at the first place where it rejoins any lane you can still reach.

## Options considered

### Option 1: Tune the walkers

Keep `walkPaths` and change its numbers: fewer walkers, stickier columns, a rule that forks keep
apart for 3 floors, plus a sibling kind rule.

**Pros**: small change, keeps the ravine and muster code.

**Cons**: walkers still drift and merge by chance, so lanes, themes and quest detours can't be
promised; the fork quality is a statistic, not a rule.

### Option 2: Build lanes on purpose (chosen)

Lay out three fixed lanes, then place branches and crossings on free rows with explicit
claims, then roll kinds per lane theme and branch flavour.

**Pros**: every fork is designed (different kinds, named flavour); lanes and themes are guaranteed;
the layout fits the 7 rows cleanly; the ravine's job comes for free.

**Cons**: a new generator (about the size of today's); more rules to test.

### Option 3: Shortcut versus detour

Let a risky branch be one big fight that skips several floors.

**Pros**: a sharp tradeoff.

**Cons**: every floor based table (budget, team size, rarity odds, mustering) would need rules for
skipped floors. You described the risky branch as "a big risky fight with big rewards", which a
same length branch of elites ending in a hoard gives without that cost.

## Decision

**Chosen option**: Option 2: Build lanes on purpose.

`generateMap` is rewritten as a lane builder: 3 themed lanes, 1 or 2 flavoured side branches per
lane (some rejoining the neighbour lane, some ending in a fork to both lanes), 2 or 3 crossings per
neighbour pair, a new hoard place, and no ravine or collapsed musters.

## Rationale

You asked for no meeting point, lanes linked only to their neighbours, and branches you choose for
what they hold ("normal, a big risky fight with big rewards, something mysterious, or a quest").
Option 1 can only make that likely; Option 2 makes it true on every seed, which is what a map you
read and plan on needs. Same length branches keep the floor tables, musters and the 22 floor
balance work of spec 0059 untouched, so balance risk is limited to what the places themselves pay.

Three lanes on rows 1, 3, 5 leave rows 0, 2, 4, 6 for branches and crossings, which keeps the
sideways map (spec 0058) readable at 1920×1080. The hoard reuses existing payouts (gold, the item
offer roll, the prisoner rarity rule), so it needs config numbers, not a new reward system.

## Feature design

**Layout grid**: rows 0 to 6 (`act.map.columns` stays 7 and keeps its name; a comment says it counts
rows on the sideways map). Lane rows `[1, 3, 5]`. A lane place on floor f is cell `(f, laneRow)`. Lane
1 (row 1) branches use row 0 or 2; lane 2 uses 2 or 4; lane 3 uses 4 or 6. Crossings between lanes 1
and 2 pass through row 2, between 2 and 3 through row 4.

**Generation order** (`src/core/map/generate.ts`, every draw from the run's `map` stream, so seeds stay
stable; the 30 layout tries are part of the contract):

1. Deal themes to lanes (`rng.shuffle(act.map.lanes.themes)`).
2. Lane spines: a node on each lane row for floors 1 to 21, roads lane place f to f + 1.
3. Layout pass on the claim grid (AC-6): crossings per pair first (count from `crossings`, floors from
   the legal set, 2 apart, direction drawn), then branches per lane (count from `branches`, lane 2
   first since it has no outer row): pick a start floor, side, length 3 or 4 and flavour that fit the
   free floors, the flavour's floor limits and unclaimed cells; then the rejoin (own, neighbour, or
   diverging end) per AC-4 and AC-5, keeping a running count per pair. A failed placement retries the
   whole pass; after 30 failures, the fallback of AC-6.
4. Kinds: fixed floors; branch places from their flavour (signature, weighted interior, hoard last on
   risky, camp mark last on quest); lane places from `kinds` with the theme boost and quest weight 0;
   neighbour bans throughout; hoard prize kind.
5. Promise marks (bounty, caravan) as today, skipping marked places; no target means a battle.
6. AC-9 fork pass.
7. Tolls as today, with `hoard` in `TOLLABLE`.

`collapseFloor` and `walkPaths` are deleted. `singleEntry` stays for act 1 only; the merged first
battle has no `lane`.

**Data model sketch** (pure types, saved with the run):

- `NodeType` gains `'hoard'`; act `kinds` lists it with weight 0 (only branches place it).
- `MapNode`: remove `bridges`; add `lane?: 0 | 1 | 2` (absent on the merged first battle and the boss; a
  branch place keeps its parent lane), `branch?: { flavour: BranchFlavour; id: number }`,
  `prize?: HoardPrize` (hoard only).
- `MapGraph`: remove `ravine`; add `lanes: readonly LaneThemeId[]` (theme id per lane index).
- In `src/core` (types only): `LaneThemeId = 'gilded' | 'warpath' | 'wilds'`, `BranchFlavour = 'risky'
| 'mystery' | 'quest' | 'calm'`, `HoardPrize = 'gold' | 'item' | 'unit'`, and the `LaneTheme` /
  `FlavourDef` shapes.
- `ActDef.map`: remove `ravine` and `paths`; add `lanes: { branches: [1, 2], rejoinNeighbour: 0.3,
branchSplit: 0.35, crossings: [2, 3], themes: LaneTheme[], flavours: Record<BranchFlavour,
FlavourDef> }`. The theme and flavour data (name, blurb, kinds, boost, signature, interior weights,
  floor limits) is written once in `src/content/lanes.ts` and referenced by both act files, so
  `src/core` never imports content (it receives them through `ActDef`).
- `config.places.hoard`: `{ gold: 12, goldPerFloor: 1.5, itemChoices: 3, prizeWeights: { gold: 4,
item: 3, unit: 2 } }`.
- `src/core/content.ts` validation: drop the ravine checks; check `branches` and `crossings` ranges,
  chances in 0 to 1, boosts above 0, every flavour signature inside its own floor limits.
- `shiftMap` carries `lane`, `branch`, `prize` (they ride along in the spread); its ravine and bridge
  handling goes.
- `RUN_STATE_VERSION` bumps once (old saves are dropped, as spec 0059 set).

**Interface surface**:

| Function / surface                             | Inputs                 | Outputs                                                                                               |
| ---------------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------- |
| `generateMap(act, rng)`                        | act data, `map` stream | `MapGraph` with lanes, branches, prizes                                                               |
| `chooseNode` on a hoard                        | node id                | gold paid; or a `treasure` style pick of finished items; or the unit joins (its worth paid when full) |
| `givesUp` (`src/core/map/reach.ts`)            | map, from, pick        | AC-16 rule; `hoard` is listed by kind                                                                 |
| Map card (`MapScreen.tsx`)                     | hovered node           | adds "Lane: <name>, <blurb>" and on a branch "<flavour>: <blurb>"; a hoard shows its prize            |
| `nodeLabel` / `nodeBlurb` (`src/ui/format.ts`) | `hoard`                | "Hoard: a guarded prize, <prize>"                                                                     |
| Hoard icon                                     | new                    | a chest with a coin pile, drawn like the other place icons                                            |

**Value sourcing**:

| Action        | Value                                                      | Source                                                                                           |
| ------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| map gen       | lane themes                                                | `act.map.lanes.themes` shuffled on the `map` stream                                              |
| map gen       | branch count, side, length, flavour, rejoin, diverging end | `act.map.lanes` + `map` stream, limits in AC-3 to AC-5                                           |
| map gen       | crossing count, floors, direction                          | `act.map.lanes.crossings`, the AC-3 legal set, `map` stream                                      |
| map gen       | lane kinds                                                 | `act.map.kinds` × theme `boost`, quest weight 0                                                  |
| map gen       | branch kinds                                               | `act.map.lanes.flavours[f]` signature and interior weights                                       |
| map gen       | hoard prize kind                                           | `config.places.hoard.prizeWeights` + `map` stream                                                |
| hoard arrival | gold                                                       | `hoard.gold + hoard.goldPerFloor × act floor`, rounded                                           |
| hoard arrival | items                                                      | `rollItemOffer` over finished items, floor rarity plus one tier, `itemChoices`, `rewards` stream |
| hoard arrival | unit                                                       | `playerUnitPool` at `prisonerRarity(ctx, act, floor)`, `places` stream                           |
| map card      | lane and flavour text                                      | theme and flavour name and blurb, by `node.lane` → `map.lanes` and `node.branch.flavour`         |
| dock          | gives up line                                              | `givesUp` with the AC-16 rule                                                                    |

**Key invariants**: no cell claimed twice; no two roads cross; every place reachable from the start
and reaching the boss; children of a fork differ in kind; quests only open quest branches; 2 musters on
every route; all draws on the `map` stream.

**Security model**: not applicable (single player, local state).

**Critical test scenarios** (`tests/map.test.ts`, rewritten):

- 500 seeds × 2 acts: lanes, fixed floors per lane, reachability, claim grid, empty rows 2 and 4 on
  floor 21, fallback never fires, verifies **AC-1**, **AC-2**, **AC-6**
- 500 seeds: crossings per pair in [2, 3], legal floors only, 2 apart, never lanes 1 and 3, verifies
  **AC-3**
- 500 seeds: branch count, length, free floors, flavour rules and floor limits, signatures, neighbour
  bans, hoard ends risky, quest camp on the last place, rejoin eligibility, verifies **AC-4**, **AC-5**,
  **AC-8**, **AC-10**, **AC-11**
- 500 seeds: each theme's kinds at least 35% of its lane, verifies **AC-7**
- 500 seeds: every fork's children differ in kind; separation metric, verifies **AC-9**, **AC-14**
- Hoard arrival for each prize kind pays it; a full warband gets the unit's worth, verifies **AC-10**
- Toll free road from every place; no toll into muster or rest, verifies **AC-13**
- `givesUp` at a branch fork lists only the branch's places, verifies **AC-16**
- `tests/muster.test.ts` and `tests/routes.test.ts` updated to per lane musters, verifies **AC-2**

## Build plan

1. Types and content: `hoard`, `MapNode.lane/branch/prize`, `MapGraph.lanes`, core lane types, remove
   ravine, bridges and `paths`, `act.map.lanes` with `src/content/lanes.ts`, `config.places.hoard`,
   content validation, save version bump, satisfies **AC-7**, **AC-8**, **AC-12**
2. Lane builder: spines, claim grid layout pass (crossings, branches, rejoins, diverging ends,
   retries and fallback); delete `walkPaths` and `collapseFloor`; `singleEntry` for act 1, satisfies
   **AC-1** to **AC-6**
3. Kinds: themes, flavours, signatures, neighbour bans, quest camp, promise marks, fork pass, tolls with
   hoard, satisfies **AC-7** to **AC-9**, **AC-11**, **AC-13**
4. Hoard place: arrival in `run.ts` (gold, finished item pick, unit), icon, labels, satisfies **AC-10**
5. `givesUp` rule, satisfies **AC-16**
6. Map screen: drop the ravine band and bridge styling (`MapScreen.tsx`, `styles.css`), add the lane,
   flavour and prize lines to the card, satisfies **AC-7**, **AC-8**, **AC-10**, **AC-12**
7. Tests (map, muster, routes, reach) over 500 seeds, satisfies **AC-14**
8. Bot (`NODE_PREF`, risky branch rule), sim before and after into `docs/PLAN.md`, tune, `npm run
check`, satisfies **AC-15**

## Consequences

**Positive**:

- Every fork is a designed choice with a name; lanes give a plan from the first fight.
- The empty ravine box and hatched bridges disappear; the map reads cleaner.
- No more forced meeting points, as you asked.

**Negative / tradeoffs**:

- Rewrites the map generator and its tests; seeds no longer reproduce old maps.
- Fewer total places per act than six merging walkers on some seeds, so place counts per kind shift;
  the sim pass covers that.
- Quest places become rarer (one per quest branch), on purpose.

**Neutral**:

- Old saves are dropped (version bump), as spec 0059 already does.
- Spec 0059 step 2's ravine parts (AC-1.9) and the muster collapse in AC-1.3 are superseded by this
  spec; the muster battle and its slot stay.

## Follow-up

- [x] Amend spec 0059 (`0001-map-foundation.md`): mark AC-1.9 and the collapse half of AC-1.3 as
      superseded by 0060.
- [x] Amend spec 0058's acceptance: the ravine band is no longer one of the allowed marks.
- [ ] Playtest one act after the build and log in `docs/PLAN.md` whether forks feel different.

## Changes during the build (2026-12-05)

Your calls while building, recorded so the spec matches the code (numbers in `docs/PLAN.md`):

- **AC-7 boosts:** the starting boosts (Gilded 3, Warpath 2) left the themes at 18% and 15% of their
  lanes, so they are Gilded 12, Warpath 7, Wilds 1.3; each theme now fills at least 35%.
- **Spec 0059 AC-2:** battles, elites and events make at least 55% of the places (was 60%); the
  Gilded Road is mostly shops by design.
- **AC-15:** the 5 point sim limit is waived. The bot's win rate fell from 39.2% to 24.2% (fewer
  battles on a lane than on the old open map); you accepted the harder game as the new baseline.
- **AC-10 items:** a hoard's item prize is a pick of `itemChoices` items of `config.places.hoard.itemTier`
  (tier 2, combined items), not the floor rarity plus one tier. An empty pool pays the gold prize.
- **Hoard kind:** `hoard` is left out of the act `kinds` table (as treasure and muster are), rather
  than listed with weight 0; lane rolls never place it.
- **AC-16:** a road not taken stops where the pick's roads meet it again, so leaving a lane lists its
  places until a crossing could lead back.
- **AC-9 fallback:** when no reroll fits a place's own rules, the clash stays rather than breaking a
  neighbour ban or a floor window (500 seed tests find none).
