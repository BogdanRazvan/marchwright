# 0161. More items, and more ways to get them

**Date**: 2026-12-25
**Status**: Built 2026-12-25, unattended; every choice marked _Assumed_ is open to change

## Summary

You asked for balanced items, many more items of every rarity, and more ways to get items during a run. This adds
33 items (35 to 68, the 6 boss relics aside), a smithy on the map, a pick of three after an elite, a trophy
item for a 3★ unit, and new events, detours and quests that pay items.

## Requirements

**Items**

- **AC-1**: Two new components: Hawk Lens (critical chance) and Ward Charm (magic resist). Every pair of the 8
  components makes exactly one tier 2 item: 36 pairs, 15 of them new. _Assumed_: new components, because the 21
  old pairs were all taken.
- **AC-2**: 10 new Unique (tier 3) and 6 new Legendary (tier 4) items, each on a recipe of two or three parts.
- **AC-3**: Every new tier 2, 3 and 4 item has an effect no other item has, and every text gets its numbers from the
  data.
- **AC-4**: Each item has its own drawing.
- **AC-5**: `npm run items`, averaged over 4 seeds: every item within ±0.15 of its tier's mean, and each tier's
  weakest, mean and strongest above the tier below's. Relics are measured on their own line, against tier 3.

**Ways to get items**

- **AC-6 The smithy**: a new place on the map. It sells three components, one tier 2 item and, from act 2, one tier 3
  item. The smith also works on items you own, loose or carried:
  - _Reforge_: pay 2 to 10 gold by rarity to turn an item into a random other one of its tier. Twice a visit.
  - _Take apart_: a made item goes back into its parts, for free.
  - Relics can be neither reforged nor taken apart.
  - Items are dragged onto the anvil or the wedge; keyboard and click work too.
- **AC-7 Elite spoils**: a beaten elite on the march shows three different components and you take one, instead of
  one picked for you. A bounty's or an omen's extra item still comes on top. A site's lord keeps his own item.
- **AC-8 Trophies**: each time a unit reaches 3★ it brings a random tier 2 item, at most twice an act. _Assumed_.
- **AC-9**: Four new events, three new detours and three new quests that pay or trade items.
- **AC-10**: Old saves load. A save made at any new screen loads at the same screen with the same offers.

**Balance**

- **AC-11**: The bot uses every new source. Win rates stay where they were, within 5 points: whole runs
  (`npm run sim`), and the runs that clear acts 2 and 3 (at most 38.8% and 45.8%, the limits of spec 0153, AC-18).
  The extra items are paid for by enemy strength, not by weaker items.

## Decision

- Effects are built from the effects the engine already has: no new battle code.
- Damage, healing and shields are shares of a stat, never flat, so an item is worth about the same at 1★ and 3★.
- The smithy is a place kind of its own rather than more rows at the inn, so it can sit on the Gilded Road and be
  a choice of route.
