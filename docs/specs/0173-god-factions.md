# 0173. God factions

**Date**: 2026-12-28
**Status**: Built, asked for by the user ("build all of them and every game we get two random god factions that can appear")

## Decision

Twelve god factions have no lines of their own. An event marks a 3★ unit with a god for gold. The unit keeps its faction and class, so it shows
three icons. Each run draws two of the twelve, and only those two can appear in it. Gods bend a rule of the fight; they are not stat boosts.

## Rules

- **AC-1**: A run's two gods come from its seed, on a roll of their own: no other stream shifts, and the daily run has the same two for everyone. The top bar shows them.
- **AC-2**: The event, *The Gods Are Watching*, comes at an event place from act 2 on, when you own a 3★ unit without a god
  and the gold for one. Until you can pay, the usual events come instead. It is sure the first time in each act.
  After that it has a `returnChance` at each later event place of the act. It never uses up an event of the act's pool.
- **AC-3**: It has one card for each of the two gods. You pick the unit, and can always walk away.
- **AC-4**: Being chosen costs 15 gold, then 25, then 35 for each unit after that.
- **AC-5**: A unit has at most one god, for the rest of the run. Selling it loses the mark.
- **AC-6**: A god counts the chosen units on the board, with tiers at 1, 2 and 3. Two units of one line both count.
- **AC-7**: The star icon stands next to the faction and class in the unit card, the army menu, the fight's panel, the synergies and on the board's ground.
- **AC-8**: A save from before this spec opens and gets the two gods its seed draws.
- **AC-9**: A fight with no chosen unit plays exactly as before.

## The gods

Numbers are in `src/content/gods.ts`, with 1 / 2 / 3 chosen units.

| God | What it does |
|---|---|
| Aurex | Takes 3 gold a fight for each chosen. Paid, the best 1 / 2 / 3 items count twice. One he is not paid for fights without him |
| Caelis | A chosen's cast is answered by the nearest ally's own skill at 40 / 55 / 70%. An answer never starts another |
| Dorrun | The first 2 / 4 / all stuns, sleeps, roots and pushes on each chosen land on the sender, twice as long |
| Vessa | When one of the first 2 / 2 / 3 allies falls, the nearest chosen picks up its best 1 / 2 / 3 items |
| Ulmar | An enemy that casts loses 7 / 11 / 15% of its max health (magic); an act boss a third of that |
| Hesh | Enemies next to a chosen gain 50 / 75 / 100% less mana, and carry a mark |
| Sable | Damage in the first 8 / 10 / 12 s comes due over the 8 s after it; each kill wipes 40% |
| Ilven | Chosen act 2.5 / 3 / 3.5 s before everyone else |
| Tamsin | The killing blow hits its dealer (an act boss for at most 10%), and nothing can hit the chosen for 1.5 / 3 / 2 s. Once, once, twice a fight |
| Pip | One of six blessings is rolled / two are rolled / you pick two. Shown before you place your units |
| Maro | Every 5 / 4 / 3 s drags the enemy's back row 2 cells in and stuns it for 1.75 s |
| Umbriel | A shade behind the enemy line at 10 / 15 / 20% of the unit's health and attack damage, without items |

Pip's six (`config.gods.dice`): full mana, a shield of 35% of max health, 30% dodge chance, 40% attack speed, the nearest enemy stunned for 3 s,
enemies left under 13% health die.

## Assumed, for the user to confirm

- Once an act for sure, from act 2, and a 35% chance to return. One visit an act alone would give two chosen units a run, and no god could reach its third tier.
- The event waits until you can pay. Before that rule it took the place of a normal event and offered nothing you could buy.
- Several units can share a god.
- The prices.
- Enemies never have gods.
- With three chosen, Pip lets you pick two blessings, not one. One pick would be weaker than the tier below.
- Changed from the mock-ups after measuring: the numbers of nine gods, Vessa's limit on fallen allies, Dorrun's double length and Maro's stun (see `docs/PLAN.md`).

## Where

- `src/core/gods.ts` draws and counts, `src/core/battle/gods.ts` is every effect in a fight, `src/core/run/gods.ts` is the event, price, fee and dice.
- `tests/gods.test.ts` has a test for each god, the event, the fee, the dice and saves.
