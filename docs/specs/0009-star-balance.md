# 0009. Star balance: every evolution is a clear upgrade

**Date**: 2026-11-28
**Status**: Proposed

## Summary

Evolving three copies of a unit into one unit a star higher should always feel like a clear step up, and
units at the same star should be roughly even. Today most steps are fine, but about a third are weak, and
Longbowmen into Crossbowmen is the weakest in the game. This spec adds a repeatable report (`npm run
stars`) that measures every step and every star's spread in simulated battles. It sets a floor and a
median for the step, retunes the numbers of the units that fall short, and adds a test so the floor holds.
Decided in an unattended (`--auto`) run, so every decision here is **Assumed** until you ratify it.

## Context

A player report: "had two Longbowmen and upgraded them to a Crossbowmen and that felt underwhelming.
Leveling up units should be better in general." Evolving takes `mergeCount` (3) identical units and gives
one unit a star higher (`src/core/run/roster.ts`). The player pays with three units and gets one board
slot back for each of the two units consumed.

On paper every step looks healthy: an evolved unit has about 1.8 times the health and 1.9 times the damage
per second of its base, in every faction. Battles tell a different story for some lines, because stats
alone miss range, positioning, passives and abilities. A first measurement (traits off, no items, mirror
teams with the same two teammates on both sides) gives each step as an "equivalent boost": the extra
health and attack damage the base needs to fight as well as the evolved unit. Median steps are +143%
(1★ to 2★), +113% (2★ to 3★) and +110% (3★ to 4★). 89 of 278 steps are under +100%, and Longbowmen to
Crossbowmen is the lowest of all, at about +50%. Changing the teammates moves single steps a lot (a
standard deviation of about 39 points), so one team setup is not enough to judge a step.

Why Crossbowmen disappoint, in numbers. Longbowmen have range 10 and +6% damage per cell to the target
(`damagePerCell`), and they shoot the farthest enemy in reach. In battle they fire from about 4.7 cells
on average, so each arrow lands for about 149 after armor instead of its listed 110. Crossbowmen hit for
about 235: a real gain of 1.58 times per shot, not the 2.1 times the stat sheet suggests. Their range
drops from 10 to 4, so they walk into the fight; they live 1.8s longer but take a third more damage and
attack about as often (9.2 against 9.0 attacks a battle). Overall a Crossbowmen deals about 1.7 times the
damage of one Longbowmen while costing three of them, and loses a duel against those three (margin
−0.67, the worst of the templars).

Two constraints shape any fix. Enemies buy evolved units at their cost when their team is full
(`src/core/run/enemies.ts`), so a stronger evolved unit is also a stronger enemy on later floors. And the
bot in `npm run sim` reaches 2★ often but never 3★ (that takes nine copies), so the sim's win rate
(28.4% over 500 runs, seeds 1 to 500) mostly reflects 2★ power and enemy strength.

## Requirements

**User stories**:

- As a player, I want every evolution to be a clear upgrade over the unit I had, so that merging three
  copies feels worth it.
- As the designer, I want one command that measures every star step and every star's spread, so that I
  can tune with numbers and see regressions.

**Acceptance criteria**:

- **AC-1**: `npm run stars` prints, for every upgrade link, the step (equivalent boost, %), the duel
  margins of the evolved unit against one base and against three bases, and the cost ratio (evolved cost
  over three base costs). It prints a summary per star level and per faction (median, lower quartile,
  minimum) and flags every link under the floor. It prints each unit's peer score, grouped by stars and
  cost, and flags outliers. Options: `--seeds N`, `--faction F`, `--unit ID`. It is a report: it exits 0.
- **AC-2**: The measurement is the one in _Feature design_ (traits off, no items, mirror teams, two
  teammate sets for the step, sides alternating), and it lives in one module that the report and the test
  both use.
- **AC-3**: Floor. Every upgrade link's step is at least +100%: the base needs at least double health and
  attack damage to fight as well as what it evolves into. In the test, the base boosted by +100% must not
  beat the evolved unit by more than a tie (margin −0.03), because the margin is not smooth near zero.
  Exception (Assumed, found during the build): links into a support cast (a summon, or a buff on allies)
  are reported but not held to the floor; their strength can't grow with stars by numbers alone (see
  Follow-up).
- **AC-4**: Median. At every star level (1★ to 2★, 2★ to 3★, 3★ to 4★) the median step is at least +115%,
  and the 2★ to 3★ and 3★ to 4★ medians are higher than before.
- **AC-5**: Longbowmen to Crossbowmen. Its step is at least +100%, and Crossbowmen beat one Longbowmen in
  a duel by a margin of at least 0.6.
- **AC-6**: Same star. Every unit's peer score is within ±0.30. Exception (Assumed, found during the build):
  the support cast units (Engineer and Enchanter lines) sit at −0.30 to −0.32 until their scaling is
  decided. AC-4 and AC-6 are checked by `npm run stars` (a full run takes about a minute), not by a test.
- **AC-7**: Numbers only. Tuning changes stats and ability amounts in character files. `mergeCount`,
  `maxStars`, how evolving works, unit costs and the effect system stay as they are. Templar lines still
  end at 3★.
- **AC-8**: `tests/stars.test.ts` checks AC-3 for every link and runs inside `npm test` in under 10s.
- **AC-9**: `npm run check` passes. `npm run evolutions` has no more rows off balance than before.
  `npm run factions` has no more tiers out of budget than before.
- **AC-10**: The bot win rate (`npm run sim -- --runs 500`) stays between 25% and 32% (baseline 28.4%).
- **AC-11**: `docs/PLAN.md` records the change with the before and after numbers, and the README command
  table lists `npm run stars`.

## Options considered

### Option 1: Fix the reported pair by hand

Retune Crossbowmen (and maybe Cardinal, the other weak templar step) until they feel right.

**Pros**:

- Smallest change, two files.

**Cons**:

- Leaves 88 other steps under +100%; "leveling up should be better in general" is not met.
- No way to see the next weak step before a player does.

### Option 2: One global star multiplier

Add a config number that multiplies every evolved unit's stats per star (for example 1.15 per star above 1).

**Pros**:

- One number, every step rises evenly, easy to undo.

**Cons**:

- Changes how evolving works, which this task must ask about first.
- Lifts steps that are already large (some 1★ to 2★ steps are +300%) and makes same star outliers worse.
- Doesn't fix steps that are weak for a reason stats can't see (Crossbowmen losing range).

### Option 3: Measured floor and median, retune the weak units, guard with a test

Build the report, set a floor (+100%) and a median (+115%), retune only the units that miss them, and add
a test for the floor.

**Pros**:

- Fixes exactly the weak steps, including the ones stats hide.
- Repeatable: the same report shows the effect of any later content change.
- Numbers only, inside the rules this task set.

**Cons**:

- Touches many character files (likely around a hundred).
- The measure depends on the teammates chosen; two teammate sets reduce that but don't remove it.

### Option 4: Change the merge rules

Make two copies evolve instead of three, or give evolved units extra stars of ability scaling.

**Pros**:

- Evolving becomes cheaper, so it feels better without touching unit stats.

**Cons**:

- Out of bounds for this task (`mergeCount` and evolution rules need your decision first), and it shifts
  the whole run economy.

## Decision

**Chosen option**: Option 3: Measured floor and median, retune the weak units, guard with a test.

Add `npm run stars`, hold every step to at least +100% and each star level's median to at least +115%,
keep each star's peer scores within ±0.30, and fix misses by retuning character numbers.

## Rationale

The report shows the problem is not one unit: about a third of all steps are under +100%, mostly at 2★ to
3★ and 3★ to 4★. A fix for one pair (Option 1) would leave the general complaint standing. A global
multiplier (Option 2) is blunt: steps already range from +11% to +400% depending on the line, so lifting
all of them by the same factor keeps the weak ones weak relative to the rest, and it changes the evolution
rules, which this task may not do unasked. Option 4 is out of bounds for the same reason.

A floor fixes the felt problem (no evolution is a letdown), and the median target makes leveling up better
in general, not just at the bottom. Retuning the weak units in their files follows how the repo already
balances (`npm run evolutions` and `npm run factions` work the same way), and a test keeps the floor from
slipping when content changes later.

## Feature design

**Measurement** (all in one module, `src/tools/starPower.ts`):

- Content copy with every faction trait switched off (thresholds made unreachable), so a unit is judged on
  itself; faction power is the `factions` report's job. No items.
- A battle pits two mirror teams: the unit under test plus two teammates, the same teammates on both
  sides, placed by `autoPlace`. Sides alternate by seed (even seeds the first team is the player).
- Teammates for a star: a fixed pair per star (Titan Mech line and Shuriken line: `robot_titan` +
  `ninja_shuriken`, `titan_mech_mk_ii` + `silent_shuriken_adept`, `titan_mech_mk_iii` +
  `phantom_shuriken_adept`, `titan_mech_omega` + `ghost_shuriken_adept`). They are what the rule below
  picked on the content of 2026-11-28, fixed so that tuning one unit never changes who fights beside the
  others (found during the build: with the rule alone, every retune moved unrelated links). The rule is
  the fallback when a fixed mate is under test: the sturdiest melee unit at that star (highest
  `maxHp × (1 + armor/100)`) and the median ranged unit by damage per second (`attackDamage ×
attackSpeed`), skipping either unit under test.
- Margin: the first team's remaining health share minus the second team's (−1 to 1), averaged over seeds.
- **Step** of a link base B to evolved E: the boost X (%) on B's `maxHp` and `attackDamage` (a `bonus`
  on B's setup) at which B's team ties E's team, found by bisection over −60% to +400% in 9 halvings. The
  margin at each X is the average over two teammate sets: teammates at B's star and at E's star.
- **Duels**: E alone against one B, and E alone against three B (informational; three copies usually win).
- **Peer score** of unit U: its average margin against every other player unit with the same stars and the
  same cost, teammates at that star. 1★ units are grouped by cost (1, 2, 3), since cost there is meant to
  buy power.
- Default 16 seeds a battle setup (8 gave steps that moved by ±20 points). `--seeds` overrides.

**Retuning rules** (for `/develop`):

1. Work in star order (2★, then 3★, then 4★), measuring again after each star, so a raised parent is
   seen by its children.
2. A link under target: raise the evolved unit (scale `maxHp` and `attackDamage` together) until its step
   reaches +110% (headroom over the +100% floor). If the base is a peer score outlier above +0.30, lower
   the base instead, or first. Keep every unit within ×0.85 to ×1.45 of its old health and attack; a unit
   that needs more gets a hand fix (lower a strong parent, or a small extra raise).
   Units whose strength is in their spell (Archmages, Priest) are tuned through the spell's numbers, not
   health and attack: scaling those gave a 7,000 health Enchanter and a 360 health Priest.
3. Same star outliers (beyond ±0.30): scale the unit toward its peers, then check its links again.
4. Round health to tens and attack damage to fives. Leave descriptions alone: tooltip numbers come from
   tokens, so they follow the data.
5. Crossbowmen are tuned by hand toward their identity (short, heavy, armor piercing bolts): more reach is
   allowed (range up to 6, still well short of the Longbowmen's 10), plus damage and health, until AC-5
   holds.
6. When two sibling paths (A and B of one parent) both change, keep them within the `evolutions` report's
   ±0.08 band.

**Value sourcing**:

| Action                | Value produced / displayed | Source                                                                              |
| --------------------- | -------------------------- | ----------------------------------------------------------------------------------- |
| `npm run stars`       | upgrade links              | `evolvesInto` of every `pool: 'player'` unit (`db.units`)                           |
| `npm run stars`       | step %                     | bisection on B's `bonus` (`pct.maxHp`, `pct.attackDamage`), margins from `simulate` |
| `npm run stars`       | teammates                  | derived per star from `db.units` stats (rule above)                                 |
| `npm run stars`       | duel margins               | `simulate` with E alone against one or three B                                      |
| `npm run stars`       | cost ratio                 | `cost` of E over 3 × `cost` of B                                                    |
| `npm run stars`       | peer score                 | average margin against same stars and cost units                                    |
| `npm run stars`       | floor, median, peer band   | constants exported from `starPower.ts` (+100%, +115%, ±0.30)                        |
| `tests/stars.test.ts` | pass or fail per link      | E's team against B's team with B at +100% (the floor): margin at least 0            |

**Key invariants**:

- The report and the test use the same measurement code and the same floor constant.
- The battle engine, merge rules, costs and effect system are unchanged; only character numbers move.

**Critical test scenarios**:

- Every upgrade link: E's team beats or ties B's team when B gets +100% health and attack damage, with
  both teammate sets, verifies **AC-3**.
- Longbowmen to Crossbowmen passes the same check, and the duel margin is at least 0.6, verifies **AC-5**.
- The full gate (`npm run check`) stays green, verifies **AC-9**.

## Build plan

1. Add `src/tools/starPower.ts` (measurement, constants) and `src/tools/stars.ts` (report), plus the
   `stars` script in `package.json`, satisfies **AC-1**, **AC-2**.
2. Run the report on the current content and record the baseline (step medians, links under the floor,
   peer outliers), satisfies **AC-4** (the before numbers).
3. Retune Crossbowmen by hand, satisfies **AC-5**.
4. Retune 2★, then 3★, then 4★ by the rules above; then fix same star outliers, satisfies **AC-3**,
   **AC-4**, **AC-6**, **AC-7**.
5. Run `npm run evolutions`, `npm run factions` and `npm run sim -- --runs 500`; fix any new off rows or a
   win rate outside 25% to 32%, satisfies **AC-9**, **AC-10**.
6. Add `tests/stars.test.ts` for the floor, satisfies **AC-8**.
7. Record the change in `docs/PLAN.md` and add the command to the README table, satisfies **AC-11**.

## Consequences

**Positive**:

- No evolution is a letdown: each one at least doubles what the base was worth.
- A standing report for star balance, next to `evolutions` and `factions`.

**Negative / tradeoffs**:

- Enemies' evolved units get stronger too, so later floors get harder unless the sim says otherwise.
- Around a hundred character files change. The tree this was branched from had uncommitted battle styles
  work in the same files (another line in each), so merging needs care, though the edits don't overlap.
- The step measure leans on the teammates chosen. Two sets smooth it, but a unit whose value is mostly
  in helping others (healers, enchanters, summoners) can still read low or high.
- One evolved unit still loses to the three copies it replaced. That is by design: three bodies focus
  fire and split the enemy's attention, and the reward for merging is the two freed board slots.

**Neutral**:

- `npm test` grows by a few seconds.

## Follow-up

- [ ] Assumed: floor +100%, median +115%, peer band ±0.30, the fixed teammates and the tie tolerance.
      Ratify or change them.
- [ ] Needs your decision (a rules change): support casts don't grow with stars. A summoned Sentry Turret
      keeps its 1★ stats (160 health, 10 attack) whatever the Engineer's star, and Empower gives allies a
      flat +30% ability power at every star. Option: summons take a share of their summoner's star bonus,
      and ally buffs get values per star. Until then the Engineer and Enchanter lines are not held to
      the floor.
- [ ] If the step stays weak for support units after tuning, consider a team context measure for them.
- [ ] If later floors get too hard, retune enemy budgets (`act1.ts` `battleBudget`) in a separate change.
