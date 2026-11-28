# 0010. Healing can't erase a fight

**Date**: 2026-11-28
**Status**: Accepted

## Summary

A player lost a fight where the enemy healed so much that it ended at nearly full health. Rebuilt in the
simulator, that enemy healed back 72% of all the damage it took. Three heal sources stack: casters on the
Mystic path heal on every cast, the mages' two unit bonus gives every ally extra mana (so more casts), and
the Monk heals a lot for a 1★. This spec trims those three numbers so healing still matters but can't undo
most of a fight. Decided in an unattended (`--auto`) run, so every decision here is **Assumed**.

## Context

The report, with a screenshot: six 1★ player units against four enemies (three 2★, one 1★). "The enemy team
won with full HP so they healed more than we could do damage. This should not be possible."

From the looks in the screenshot the fight is most likely (Assumed): the player's Mage Spellguard, Squire,
Monk, Foot Archer, Ranger Trapper and Laser against Warded Frostweaver, Warded Enchanter, Adept Pyromancer and
Monk, on about floor 8 (enemy budget 14, +10% enemy stats). Rebuilt over 60 seeds, the enemy wins every
time and ends with 82% of its health. The player's team deals 2,348 damage; the enemy heals 1,683 of it
(72%): the Monk 811, the Warded Frostweaver 524 and the Warded Enchanter 347.

Healing is not out of hand in general. In 660 fights between two equal budget teams (floors 4 to 14), a
team heals back a median 7% of the damage it takes, 22% at the 90th percentile and 47% at the 99th; the
winner ends above 80% health in 1% of them. The reported fight sits past that worst case for two reasons:
the player's team was well under that floor's budget (healing is flat, so it covers more of a small
damage output), and the heal sources in it multiply each other:

- **Mystic** (21 units, path B of every caster line): whenever it casts, it heals the weakest ally for 12%
  of its own max health. Mystic units are the sturdy path, so the heal is large.
- **Mages, 2 units**: every ally regenerates 4 mana a second, so everyone casts more often, healers
  included. `npm run factions` already rates this tier STRONG (6.4% team power per slot, band 3 to 5.5%).
- **Monk** (1★ templar healer): 180 at once plus 35 a second for 4s, every cast.

## Requirements

**User stories**:

- As a player, I want my damage to count, so that a fight against healers is lost or won on strength, not
  undone by heals.

**Acceptance criteria**:

- **AC-1**: The rebuilt fight (teams above, enemy +10% stats), averaged over 20 seeds, ends with the enemy
  at no more than 65% health, and the enemy heals back no more than 55% of the damage it takes
  (`tests/healing.test.ts`).
- **AC-2**: Across equal budget fights (floors 4 to 14, 60 seeds each), the 99th percentile of healing as
  a share of damage taken is no higher than before (47%).
- **AC-3**: `npm run factions -- --trait mages`: the 2 unit tier is inside its budget band, and each
  higher tier is at least as strong as the one below.
- **AC-4**: Numbers only: no change to how healing, mana or battles work. Tooltips follow the data.
- **AC-5**: `npm run check` passes; the bot win rate (`npm run sim -- --runs 500`) stays between 25% and
  32%.

## Options considered

### Option 1: Trim the three heal sources

Mystic heal 12% to 8% of max health, mages' 2 unit regeneration 4 to 2.5 mana a second, Monk heal
180 + 35/s to 155 + 30/s.

**Pros**:

- Hits exactly what stacked in the report; each is one number.
- Also brings the mages' 2 unit tier back into its budget band.

**Cons**:

- Mystic units and Monk lose some identity strength; Mystic steps in `npm run stars` drop and need
  checking.

### Option 2: A healing reduction rule

For example, all healing is reduced by 30% after the first 15 seconds, or attacks apply a "wounded" effect.

**Pros**:

- Works against every heal source, now and future.

**Cons**:

- Changes how battles work, which needs your decision first; it also weakens player healers in fair
  fights where healing is fine (median 7%).

### Option 3: Only trim the mages' bonus

**Pros**:

- One number; the biggest single effect (82% to 64% end health in the rebuilt fight).

**Cons**:

- Leaves 64% end health and 55% healed: still a fight where heals erase most damage.

## Decision

**Chosen option**: Option 1: Trim the three heal sources.

Mystic heals 8% of max health on cast, the mages' 2 unit bonus is 2.5 mana a second, and the Monk heals
155 plus 30 a second for 4s. The weaker Mystics made the mages' 4 and 6 unit tiers read too strong in
`npm run factions` (6.2% and 5.9% a slot), so both go from 4.5 to 3.5 mana a second (5.4% and 5.3%).

## Rationale

The rebuilt fight shows which numbers carry the problem: the mages' regeneration alone takes end health from
82% to 64%, the Mystic cut to 73%, the Monk cut to 78%, and all three together to 59% (46% healed). The
fair fight scan shows healing in general is healthy, so a global rule (Option 2) would punish the common
case to fix the outlier, and it changes battle rules this task may not change unasked. Trimming one number
(Option 3) leaves the reported symptom half there.

## Feature design

**Measurement**: `tests/healing.test.ts` rebuilds the fight with `simulate` (real content, faction bonuses
on), placing both teams with `autoPlace`; the enemy gets `bonus` +10% health and attack damage (floor 8's
`enemyStatMult`). Health share is the enemy's remaining health over its max; healed is the enemy's heal
events over the damage (to health and shields) it took, overtime excluded.

**Value sourcing**:

| Action        | Value                                            | Source                                                 |
| ------------- | ------------------------------------------------ | ------------------------------------------------------ |
| Mystic heal   | 8% of caster max health                          | `passive.triggers[0]` of the 21 Mystic character files |
| Mages bonus   | 2.5 / 3.5 / 3.5 mana a second at 2 / 4 / 6 units | `src/content/traits.ts`, mages thresholds              |
| Monk Medicine | 155 at once, 30 a second for 4s                  | `src/content/characters/templars/monk.ts`              |
| Test teams    | the rebuilt fight                                | Assumed from the screenshot (see Context)              |

**Critical test scenarios**:

- The rebuilt fight passes AC-1's two limits, verifies **AC-1**.
- `tests/items.test.ts` mage bonus check reads 2.5, verifies **AC-3**, **AC-4**.

## Build plan

1. Mystic 12% to 8% in the 21 files, mages' regeneration 4 / 4.5 / 4.5 to 2.5 / 3.5 / 3.5, Monk heal 155 + 30/s, satisfies
   **AC-4**.
2. Add `tests/healing.test.ts`; update the pinned mage regeneration in `tests/items.test.ts`, satisfies
   **AC-1**, **AC-3**.
3. Run the fair fight scan, `npm run factions -- --trait mages`, `npm run check` and the sim, satisfies
   **AC-2**, **AC-3**, **AC-5**.
4. Run `npm run stars` again (spec 0009) and fix any Mystic or Monk step this pushes under the floor.

## Consequences

**Positive**:

- Healer teams can't erase a fight they're losing on damage; the mages' 2 unit tier is back in budget.

**Negative / tradeoffs**:

- Player healers and mage teams are weaker too.
- The test pins one Assumed composition; if the real units differ, the numbers above still hold but the
  test guards a near neighbour of the reported fight.

## Follow-up

- [ ] Assumed: the teams read from the screenshot, and the 65% / 55% limits. Ratify or name the real units.
- [ ] The rebuilt fight is lost every time because six 1★ commons were well under floor 8's budget; that is
      the economy and difficulty curve, not healing.
- [ ] Robots' repair (5.4% of max health a second at 2 units) is the largest heal source per second in fair
      fights; it is part of the queued faction pair bonus work.
