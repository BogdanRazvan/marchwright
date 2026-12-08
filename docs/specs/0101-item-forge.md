# 0101. Item forge: real item art, upgrades from everything you own, test fights through the prep screen

**Date**: 2026-12-08
**Status**: Accepted

## Summary

Items looked like flat placeholder icons. You asked for items that look like real gear, in the style of
the round 3 designs (https://claude.ai/artifact/KneYCAgj7s8Hs5QNEFgGk1). The item bench should list, above
it, every item you can make from what is on the bench and on your characters. The testing area should let
you give items to the units in a fight or put them on the item bench. Its Watch fight button should open
the real screen before a fight, where you press Fight.

## Requirements

- **AC-1 Art**: every item in `src/content/items.ts` has a hand-drawn SVG in `src/assets/items/<id>.svg`,
  made by `npm run item-art` (`src/tools/itemArt.ts`) in the round 3 style:
  - a thick ink outline, a base colour, shade and sheen gradients, glowing rune lines and glints;
  - a bevelled bronze relic frame around it, with a backdrop that shows the tier (tier 1 grey Common,
    tier 2 blue Rare, tier 3 purple Unique, tier 4 gold Legendary);
  - each file is self-contained (its own `<style>` and `<defs>`), so it works as an `<img>`.
  `ItemIcon` drops its own border and paper background, because the frame is part of the art.
- **AC-2 Upgrades above the bench**:
  - Above the item grid, one chip for each item you can make. A pair counts when it comes from your
    loose items and the items your units carry.
  - Each chip shows its two parts stacked, then `▸ [result]`. A part one of your units carries has a gold
    dot, and the chip's label names that unit.
  - The list shows two rows. A "+N" chip opens the rest.
  - In the top band, the bench is one row of 8, so the list fits above it.
  - Clicking a chip makes the item: the core action `craftItem`.
- **AC-3 `craftItem`** (`src/core/run/items.ts`): takes two item refs, each `{ kind: 'bench', index }` or
  `{ kind: 'unit', uid, index }`, which must be two different items that combine.
  - When a part came from a unit, the result takes that part's slot on that unit, and the other part is
    removed from wherever it was.
  - With both parts on the bench, the result goes on the bench.
  - It never needs a free slot. It is unit tested.
- **AC-4 Testing area, items**: besides giving a placed unit items (already there), the fights tab has an
  item bench list. You add any item to it from a searchable list of every item, and remove one by
  clicking it. It is saved with the setup.
- **AC-5 Testing area, Watch fight**:
  - Watch fight starts a practice run (never saved, out of the run history, as in spec 0089) standing on
    the prepare screen of a battle.
  - Your side is the test's player units on their cells, with their items. The enemy is the test's enemy
    units. The item bench is the test's item bench list.
  - There are enough board slots for every test unit.
  - You can move units, drag items and use the upgrades, then press Fight. When the fight's result is
    closed, you are back in the testing area's fights tab.

## Decision

- The item set itself stays: the 27 items, their stats and effects are unchanged, so there is no
  balance change.
- The round 3 set's tier 3 and 4 items are left for a later change:
  - their recipes take three parts;
  - their effects (chain lightning, taunt, freeze, revive) need new mechanics and a balance pass with
    `sim`.
- Ability power stays until that pass, as decided before.
