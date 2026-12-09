# 0106. Treasure chests have a rarity

**Date**: 2026-12-09
**Status**: Done

## Summary

A treasure node was a pick of 3 components. Now it is a chest with a rarity rolled when you open it:
common, rare, unique or legendary (the item tiers 1 to 4), the better the rarer. The chest offers 3
items of its rarity, or a gold pile that grows with the rarity. You take one.

## Decisions (yours, 2026-12-09)

- Rarity odds, the same all run: common 55, rare 30, unique 12, legendary 3
  (`config.places.treasure.rarityWeights`).
- Gold pile by rarity: 5, 10, 18, 30 gold (`config.places.treasure.gold`), near what the same rarity
  costs elsewhere (inn component 5, inn item 12, prisoner ransom 6/9/14/20).
- 3 items to pick from (`config.places.treasure.choices`). The gold pile is a fourth card beside them.

## Acceptance criteria

- AC-1: opening a treasure node rolls a rarity from the weights on the `rewards` stream, then 3
  distinct unlocked items of that tier.
- AC-2: `pickItem` adds the item to the inventory; `takeTreasureGold` adds the rarity's gold pile.
  Either returns to the map; leaving takes nothing.
- AC-3: the screen names the chest by rarity ("Rare chest") and shows the gold pile as a card.
- AC-4: the place tooltip and gain chips say item or gold, not component.
- AC-5: content validation fails when a rarity that can roll has fewer unlocked items than `choices`.
- AC-6: a saved treasure phase without rarity or gold is rejected as invalid.

`componentChoices` (only the old treasure read it) is removed. Tests: `tests/treasure.test.ts`.
