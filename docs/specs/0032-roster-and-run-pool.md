# 0032 · Roster plan, faction unlocks and the per-run pool

**Status**: Draft: direction decided in chat, open calls below, nothing built yet
**Date**: 2026-12-01
**Authorized by**: raz-modex, in chat (2026-11-30 to 2026-12-01: "at least 10 factions, but 4 or 5 in
one game"; "1 of two special factions available each game"; "4 units / faction available each game";
"an exact number of common, rare, unique and legendary units each game"; "just 5 [factions] at start
... one faction per act ... other factions when some achievement is made"; factions differ in size and
only roughly follow the rarity mix; "if the selected factions could not possibly match the requested
number then just add another faction"; faction bonuses "wide open")

## Context

Today: 2 factions (Templars 4 lines, Eastern Dynasty 6 lines), 4 classes (spec 0030), every line in
every shop. The sim shows 3 star units in only 2 to 13% of final warbands with 10 lines in play: each
line added thins the shop, so evolutions get rarer. A game needs a pool of about 16 to 20 lines to keep
copies findable while runs still differ.

## Decided

### Roster

- **At least 10 regular factions**, plus **2 special factions**.
- **Factions differ in size**: from 1 or 2 lines up to 9 or more. A line is one character at 1, 2 and 3
  stars (spec 0029's character builder makes one line per request).
- **Rarity mix per faction is a guideline, not a rule**: close to about 35% common, 30% rare, 20%
  unique, 15% legendary. Factions with 1 or 2 lines are exempt. A balance report flags a faction that
  drifts far from it; nothing fails on it.

| Lines in the faction | Common | Rare | Unique | Legendary |
| -------------------- | ------ | ---- | ------ | --------- |
| 4                    | 1      | 1    | 1      | 1         |
| 5                    | 2      | 1    | 1      | 1         |
| 6                    | 2      | 2    | 1      | 1         |
| 7                    | 3      | 2    | 1      | 1         |
| 8                    | 3      | 2    | 2      | 1         |
| 9                    | 3      | 3    | 2      | 1         |

(The table is the target shape, a reference for the character builder, not enforced.)

### Unlocks (meta progression)

- **5 factions unlocked at the start**, enough for a first play. They should be the most readable
  factions (plain stat bonuses, clear roles); mechanics heavy factions unlock later.
- **One faction per act**, on the **first** clear of each act (3 in all).
- **The last 2 from achievements** (for example: win with 4 Vanguards). 5 + 3 + 2 = 10.
- Unlocks live in a **profile save**, separate from the run save: they persist when a run is abandoned.
  The unit data already has an `unlocked` switch on every unit; nothing reads it for this yet.

### The per-run pool

- Each game uses **4 or 5 of the unlocked factions**, random, plus **one of the two special factions**.
- Not every line of a chosen faction is in the game: **about 4 lines per faction**, random.
- Each game's pool has an **exact number of lines per rarity**, whichever factions are drawn.
- The draw, from the run's seed (deterministic, replayable):
  1. pick the factions at random from the unlocked ones;
  2. check that, for each rarity, the chosen factions together hold at least the required number of
     lines; **if not, add another unlocked faction** and check again;
  3. fill each rarity's count with random lines from the chosen factions. Factions end up uneven (a
     small faction may give 1 line, a big one 8), as long as the totals match exactly.
- The draw makes **no assumption about bonus shapes**: it only checks that each chosen faction has at
  least one bonus level reachable with the lines drawn (from that faction's own data). A faction with
  no bonus needs no check.
- A test checks that **the starting 5 factions can always meet the counts**, so a new player's game is
  never short. Lowering the counts at run time is not allowed; a shortfall is a content error.

### Faction bonuses

- **Wide open, to decide later.** Factions will differ a lot: some give a big bonus with exactly one
  unit and nothing at two or more; some lose their bonus while another faction is present; not all use
  2 and 4. Spec 0030's pattern (team-wide by default, more for members at higher levels) is a default,
  not a rule.
- A bonus that switches off when another faction is present needs a new engine condition (today a
  bonus depends only on its own trait's count). Spec it when the first faction needs it.

### Special factions

- One of two special factions is in every game. **How they work is open.** Directions raised:
  mercenaries (neutral units that count toward any faction you have), heroes (one unique,
  non-duplicable unit with a run defining passive), or a run modifier (a rule change that is always on).

## Open calls (recommendations, not yet decided)

1. **Early runs**: use 4 factions per game until 6 or more are unlocked, then 5 (with 5 unlocked and 5
   per game, every early run would have the same factions). Recommended: yes.
2. **Locked factions as enemies**: locked factions may appear as enemies in acts 2 and 3 before they
   are unlocked (the faction unlocked by clearing an act shows up in that act). Recommended: yes.
3. **Count lines, not unit IDs, for bonuses**: today the 1 star and 2 star of the same line count as two
   units; with about 4 lines of a faction per game that inflates bonuses. Recommended: yes.
4. **Class guarantee**: the draw leaves every class at either 2 or more lines or none, so no class
   bonus shows up unreachable. Recommended: yes.
5. **Exact counts per game**: 5 factions: 8 common, 6 rare, 4 unique, 2 legendary; 4 factions: 6, 5,
   3, 2 (plus the special faction's lines). Recommended: yes.
6. **Build order**: build the draw now with today's 2 factions (pool screen, library "in this run"
   filter, sim over random pools), before more factions exist. Recommended: yes.
7. **A newly unlocked faction is guaranteed in the next run**, so the player tries what they earned.
   Recommended: yes.

## What the build will need (once the calls are made)

- `src/core/run`: the seeded pool draw (factions, then lines per rarity, then the class guarantee);
  offers, shops and enemy generation draw only from the run's pool.
- A profile save (unlocked factions, achievements, first act clears) beside the run save.
- UI: a start of run screen with the run's factions and lines; a library filter "in this run"; locked
  factions as silhouettes; an unlock notice.
- Tools: `npm run sim` draws a new pool per run and reports win rate per faction across pools, run
  with "starting 5 only" and with "all unlocked"; a report of each faction's rarity mix against the
  guideline.
- Targets: bot win rate 25 to 40%; 3 star units in about 30 to 50% of winning final warbands (under
  15% today); the bot wins with at least 4 different faction and class mixes; no line picked more than
  twice the average.

## Superseded

An earlier suggestion in the same chat (5 factions in total, 3 of 5 drawn per run, every faction
exactly 2 common, 2 rare, 1 unique, 1 legendary) is replaced by the plan above.
