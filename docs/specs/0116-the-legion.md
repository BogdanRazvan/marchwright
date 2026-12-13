# 0116. The Legion, a shield-wall faction that wins by formation

**Date**: 2026-12-13
**Status**: Accepted

## Summary

A ninth faction: the Legion, six lines (18 units: 2 common, 2 rare, 1 unique, 1 legendary) of disciplined soldiers. Their trait is the Shield Wall:
a unit takes less damage for each ally standing next to it, so where you place the team matters as much as
who is in it. The trait works only at exactly 4 Legion units (a cohort), a shape no other faction uses.

## Context

Eight factions use six trait shapes: the ladder (Templars, Elves), the pact at 3 and 6 (Eastern Dynasty),
the deep tiers (Barrow 3/7, Dwarves 3/5, Sultanate 4), parity (Northmen 2/4/6) and odd counts (Coven
1/3/5). Their main bonuses are armor, attack speed, rising dead, chill, the prey mark, a cannon, the
sandstorm's misses and the hex. No trait reads the board itself: where a unit stands changes nothing
except who it reaches.

The engine knows adjacency (Chebyshev distance 1, `onEnemyAdjacent`, `adjacentDamageBonus`) but has no stat
that counts the allies next to a unit. Stacking buffs exist (`stacking: 'stack'`) with no cap.

The Coven's arrival (spec 0115) and the Sultanate's (spec 0114) each spread the shop thinner and cut the
bot's win rate; the act budgets were retuned both times. The Legion and the Orc Warbands (spec 0117) come
in together, so the budgets get one retune for both.

## Requirements

**User stories**:
- As a player, I want a faction where placement decides fights, so that setting up my board is a real
  decision and not only a shopping one.
- As a player, I want to see the wall form and break during a fight, so that I can tell why my team held.

**Acceptance criteria**:
- **AC-1**: The Legion trait applies only at exactly 4 distinct Legion unit ids on a team (summons don't
  count); at 1 to 3 or 5 and more it gives nothing.
- **AC-2**: While active, every unit on the team takes a set percent less damage (after armor, every
  source) for each living ally in the 8 cells around it, counting up to 3 allies. Legion units take a
  larger percent per ally. The count is live: an ally dying or moving away drops it at once.
- **AC-3**: A unit's current wall count shows as small shield pips under its feet (0 to 3), and the
  pips update when the count changes.
- **AC-4**: The six lines below work as written in a battle, each star keeping its earlier twists
  (`tests/legion.test.ts`).
- **AC-5**: Each unit has its own figure and sprite with the Legion mark and none of another faction's
  (`tests/figures.test.ts`, `tests/factionLooks.test.ts`, `tests/sprites.test.ts`).
- **AC-6**: All six lines are in the run pool and evolve to 3 stars (`tests/content.test.ts`).
- **AC-7**: The exactly 4 tier is inside the exact band in `npm run factions` (4 to 7% per slot), measured
  with the tool's normal placement. Judged once all six lines exist.
- **AC-8**: No Legion unit beyond ±0.25 of its cost peers (`npm run power`), every star step over +100%,
  no rarity break (`npm run stars`), bot win rate 25 to 40% over both acts.
- **AC-9**: Every number in a tooltip comes from a `{...}` token.
- **AC-10**: The trait panel, recruit pips and library show the Legion's single tier at 4, with no pips past 4.
- **AC-11**: Both sides can be Legion; each side's wall uses its own tier.

## Options considered

### Option 1: A new stat, damage taken per adjacent ally, read live in `damage()`

`wallPct` (percent less damage per adjacent ally) and `wallCap` (3) as stats; the trait grants them through
`stats` (all allies) and `memberStats` (Legion). `damage()` counts living allies around the target at the
moment of the hit.

**Pros**: always correct, no events to keep in sync; one small function; items or later units can use it.
**Cons**: a neighbour count on every hit (8 cells, cheap).

### Option 2: Buffs refreshed when units move or die

**Pros**: the count lives in a buff the UI already lists.
**Cons**: every move, death, summon, dash and knockback must refresh it; easy to miss one and drift.

## Decision

**Chosen option**: Option 1, a live count in `damage()`.

**Implementation skills**: `faction-builder` · `character-builder`

## Rationale

The wall must be exactly right at the moment of each hit, and units move, dash, get pulled and die all
through a fight. Counting at the hit has no state to fall out of sync; a buff (Option 2) needs a refresh
hook on every way a unit can move. The cost is eight cell lookups per hit.

## Feature design

| Thing | Where | Fields |
|---|---|---|
| New stats | `Stats` + defaults in `config.ts`, UI names | `wallPct` (0 = none), `wallCap` (default 3) |
| Legion trait | `traits.ts`, id `legion`, `kind: 'faction'` | one tier, `match: 'exactly'`, count 4 |
| Damage cut | `damage()`, after armor, with `damageTakenMult` | × (1 − `wallPct` × min(allies around, `wallCap`) / 100) |
| Pips | `src/render3d`, through the ink patch | 0 to 3 shield marks from the live count |
| Units | `src/content/characters/legion/*.ts` × 18 | `faction: 'legion'` |

Starting numbers (tuned with `npm run factions`): all allies 4% per adjacent ally, Legion units 8%; at 3
allies a legionary takes 24% less.

**New pieces the roster needs**: a `standard` object (a planted banner that counts as an ally for the wall
and can be hit, like the Dwarves' cannon but placed by a skill); a `formUp` effect (moves allies into the
nearest free cells around the caster); `perAdjacentAlly` as an amount source.

**Key invariants**: dead, untouchable and underground allies don't count; summons do (they stand in the
line); the standard counts as one ally. Deterministic, ties by unit id.

### The roster (drafted, for your approval)

Each star keeps its line's skill and passive and adds the twist shown.

| Line (rarity, class) | 1★ | 2★ | 3★ |
|---|---|---|---|
| Hastatus (common, vanguard) | **Testudo**: raises his shield for 3s: he takes 50% less and allies next to him take 25% less. **Locked Shields**: more armor for each ally next to him. | **Princeps**: Testudo also taunts enemies next to him. | **Triarius**: Testudo covers allies within 2 cells. |
| Velite (common, marksman) | **Pilum Volley**: a pilum flies through every enemy in a line; each it hits loses armor for 4s (the bent pilum drags its shield). **Skirmisher**: deals more to enemies standing next to one of his allies. | **Pilum Hurler**: throws two pila, in two lines. | **Lancer Primus**: a pilum that kills pins the enemy behind it (stunned 1s). |
| Signifer (rare, mystic) | **Raise the Standard**: plants a standard in a free cell beside her; allies within 2 cells attack faster, and the standard counts as an ally for the wall. **Rally**: allies next to the standard gain mana each second. | **Aquilifer**: the standard heals allies around it every 2s. | **Eagle Bearer**: planting it stuns enemies within 1 cell for 1s. |
| Optio (rare, blade) | **Gladius Drill**: three quick stabs at his target, each dealing more for every ally next to him. **Close Ranks**: when an ally next to him dies, he steps into its cell and attacks faster for 4s. | **Tesserarius**: the last stab also hits the enemy behind the target. | **Evocatus**: after Close Ranks, his next Gladius Drill comes at once. |
| Centurion (unique, blade) | **Hold the Line**: swaps places with the most hurt ally next to him and blocks the next 3 attacks on himself. **Vine Staff**: each Legion ally next to him deals 10% more. | **First Spear**: after the swap his next attack hits all enemies next to him. | **Tribune**: Hold the Line also shields the swapped ally. |
| Legate (legendary, vanguard) | **Form Testudo**: every Legion ally steps into the free cells nearest him and gains a shield for each ally next to it. **Triumph**: each enemy killed next to one of his allies gives the whole team a small shield. | **Consul**: the shields are larger and last longer. | **Imperator**: after forming, the block marches one cell toward the enemy and knocks back what it meets. |

**Look**: rectangular red shields, crested helms, segmented plate, short swords and pila. Faction mark
(`FACTION_LOOKS`): a **tall rectangular shield** plus a **transverse crest** on the helm (new headwear mapping
in `src/art/human.ts`). Growth across stars: crest from plain to a red brush, a cape at 3★, an eagle
standard for the Signifer line. Colour: oxblood red with brass.

**Critical test scenarios**: exactly 4 gives the cut and 3 or 5 give none (AC-1); a unit with 0, 1, 3 and 5
neighbours takes the right damage, capped at 3 (AC-2); killing a neighbour mid-fight drops the cut on the
next hit (AC-2); the standard counts as an ally and can be destroyed (AC-4); Form Testudo moves allies to
the nearest free cells, ties by unit id (AC-4); both sides Legion (AC-11); every skill and twist (AC-4).

## Build plan

1. Core: `wallPct`, `wallCap`, the live count in `damage()`. **AC-2**, **AC-11**.
2. Content: the `legion` trait (exactly 4), colour, emblem, `FACTION_HUE`, `FACTION_LOOKS`, crest mapping. **AC-1**, **AC-9**.
3. UI: trait panel, pips and library for one tier at 4. **AC-10**.
4. Slice one: the Hastatus line, playable in a run. **AC-4**, **AC-5**, **AC-6**.
5. Render: wall pips. **AC-3**.
6. Velite, Optio and Centurion lines (`perAdjacentAlly`, a step into a fallen ally's cell). **AC-4** to **AC-6**.
7. The standard object, then the Signifer line. **AC-4** to **AC-6**.
8. `formUp`, then the Legate line. **AC-4** to **AC-6**.
9. Balance with spec 0117: `factions`, `power`, `stars`, `evolutions`, `sim`, `match-model`; act budgets
   retuned once for both factions; before and after in `docs/PLAN.md`. **AC-7**, **AC-8**.
10. `npm run check` green. **AC-9**, **AC-10**.

## Consequences

**Positive**: placement becomes a real decision; a counter to burst on one target; two reusable stats.

**Negative / tradeoffs**: a single exact tier is strict, so a fifth Legion unit switches it off; the bot and
the enemy bands place by simple rules and may not cluster, so `npm run factions` may undersell it; a ninth
faction thins the shop again; area damage (the Dwarves' cannon, Coven bursts) is its natural counter.

**Neutral**: traits count distinct ids, so a 1★ and a 2★ of one line count as two Legion units.

## Follow-up

- [ ] Approve or change the roster table before slice one.
- [ ] Your call: six lines, 2 common, 2 rare, 1 unique, 1 legendary (the Optio line added as the second rare).
- [ ] Assumed: one tier at exactly 4 (the cohort); no second tier.
- [ ] Assumed: the wall helps all allies, Legion units twice as much; up to 3 neighbours count.
- [ ] Assumed: summons and the standard count as neighbours.
- [ ] Assumed: faction id `legion`, display name "The Legion", colour oxblood red with brass.
- [ ] Assumed: unit stats and skill numbers come from cost peers at build time.
- [ ] Assumed (balance): the wall is 12% per neighbour for every ally and 8% more for Legion units (20%), up
  to 3 neighbours: 4% and 4% measured 1.4% a slot against the 4 to 7% band, 8% and 6% 2.8%; now 4.7%.
- [ ] Assumed (build): the cap is a stat the trait gives (`wallCap`), so a wall only exists with the trait.
  Locked Shields therefore blocks the first attack of each enemy that steps next to the Hastatus instead of
  adding armor per neighbour.
- [ ] Assumed (build): the Pilum Hurler's second pilum hits the enemy nearest the target (not a second
  line); the Lancer Primus's pilum stuns everything it pierces for 0.75s instead of pinning on a kill.
- [ ] Assumed (build): the standard is a summoned unit (three ids, one per star: `legion_standard`,
  `aquila_standard`, `eagle_standard`), so summons standing in the line count for the wall. Rally gives mana
  to allies next to the Signifer, not next to the standard. The aura is 12% attack speed (20% measured strong).
- [ ] Assumed (build): Close Ranks does not step into the fallen ally's cell; it only speeds him up.
- [ ] Assumed (build): Vine Staff helps every ally next to the Centurion, not only Legion ones.
- [ ] Assumed (build): Triumph fires on any enemy death (at most every 2s); the Imperator pushes enemies
  within 2 cells back instead of marching the block forward.
- [ ] Build: the wall pips are a `wall` status the battle reports with the count (`reportWalls`), drawn as a
  gold ring sized from the unit's `wallCap` (`cap` on the event; `src/render3d/hexRing.ts`, reused).
- [ ] Assumed (review 2026-12-13): Skirmisher counts only allies that can attack, so a standard beside the
  target does not engage it.
