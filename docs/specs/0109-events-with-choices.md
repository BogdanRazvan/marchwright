# 0109. Events worth stopping for

**Date**: 2026-12-09
**Status**: Accepted

## Summary

Asked 2026-12-09: "events need to be more interesting and will always have between 2 and 4 options".
The user picked every design from the event suggestions page (https://claude.ai/artifact/KwbLmPimWtNxSYSb32QjZX)
and asked for at least 20 more. Today's 8 events are two cards that trade gold or health for one random
thing; this spec gives events cards that read your board, picks you control, risks that land later,
gambles with stated odds, and fights. Act 1 and act 2 share one pool of 37 events.

## Rules

- Every event in an act's pool has 2 to 4 choices (a test checks it). Every card does something: no
  "leave" card in a pool event.
- Most events have one card that a faction or class on your board unlocks (`requires`), so boards
  read differently.
- All numbers live in the event's data (`src/content/events.ts`) or `config.events`.

## Engine: new outcomes (`EventOutcome`, `src/core/defs.ts`)

| Outcome | What it does |
| --- | --- |
| `bless {stats, fights?, who?}` | A timed blessing (spec 0108) for the board, the `picked` unit, or one trait's units. `fights` defaults to `run.blessingFights`. `Blessing` gains `uid?` and `trait?`. |
| `omen {omen}` | Something that waits on the road ahead, kept in `RunState.omens` and shown as a chip in the top bar. |
| `gamble {chance, win, lose}` | Rolls on the `events` stream: applies `win` or `lose`. The result reads `result` or `lostResult`. |
| `challenge {foe?, budgetMult?, win}` | A fight the event offers. With `foe`: the picked unit duels that unit at the floor's enemy scaling; a loss wounds it (spec 0059). Without: a prepare screen fight against the act's units at `budgetMult` times a battle's budget; a loss costs health but never the last. A win applies `win`. No battle pay. |
| `sellPicked {bonus}` | The picked unit leaves for its cost in gold plus `bonus`; its items go to the inventory. |
| `copyPicked` | A copy of the picked unit joins (its gold worth if there's no room). |
| `scoutBoss` | Removed 2026-12-27: no event shows the boss's escort. |
| `replaceItem {take, give}` | Takes one copy of an item you own (inventory first, then units) and gives others. Built from a roll. |
| `peek` | Shows what one sealed card holds; the event stays open. |
| `randomUnit {cost, trait?}` | As before, from one faction or class when `trait` is set. The card is not dealt when the run's pool has no such unit at that cost (2026-12-27). |

Omens (`Omen`):

| Omen | Effect |
| --- | --- |
| `harder {on, budgetMult, gold, itemTier?}` | Your next `battle` or `elite` has a bigger enemy team. Win it and it pays `gold` (and an item of `itemTier`) on top. Spent when that fight ends. |
| `foeJoins {unit}` | That unit joins the enemy in your next battle or elite. |
| `tithe {gold?, health?, fights}` | After each of your next `fights` march fights: gold or health changes (health never below 1). A curse is a health tithe; a loan a gold one. |
| `skip` | The next battle place you enter is passed by with no fight and no pay. |
| `bossHp {pct}` | The act boss's team fights with `pct`% less health. |
| `shopTax {gold, visits}` | Recruits cost `gold` more at your next `visits` recruit rows. |

## Engine: two rolled events

Events may roll on arrival, as places do (spec 0059), and build their cards from the roll:

- **Forge** (`roll: forge`): picks one component you own and a combined item it makes, and one combined
  item you own with its two parts. Cards: finish the component into that item, melt the combined item
  into its parts (each barred when you own none), a Vanguard blessing, sell the scrap.
- **Crates** (`roll: crates`): three sealed crates with their contents shuffled. Opening one applies its
  contents. A Marksman can peek at one first; the peeked crate then shows its contents on its card.

## Events

Reworked (8): Wayside Shrine, Mercenary Camp, The Cold Forge, The Deserter, Cursed Hoard, Healer's Hut,
Training Grounds, Smuggler's Cart. New from the suggestions page (8): The Dice Den, The Rival Warband,
The Ferry, The Old Master, The Pilgrim Caravan, The Seer, The Bridge Toll, Sealed Crates. New (21):
Plague Village, The Beached Longship, The Tea House, The Tourney, Wolf Pack, The Alchemist, The Siege
Camp, The Crossroads, The Lost Child, Storm on the Pass, Bandit Ambush, The Oracle Bones, The Wandering
Bard, The Collapsed Mine, The Bone Market, Holmgang, The Knight's Grave, The Merchant Prince, The Ghost
Regiment, The Dojo, The Mirror Pool. Each event's cards are in `src/content/events.ts`.

## UI

- Card kinds and icons for the new outcomes (Gamble, Bless, Fight, Sell, Pass, Scout). A sealed crate
  card reads as sealed until peeked.
- The top bar shows one Omens chip with the count; its tooltip lists each omen.
- A skipped battle shows the "Sailed past" event with one Go on card.

## Assumed

- Duel foes use the act's enemy scaling for the floor, as the traveler does (spec 0095).
- An event fight pays no battle gold; its `win` outcomes are the pay.
- Old saves stay valid: `omens` is optional.
- The bot takes the first card it can, as before, so card order is tuned for `npm run sim`.
