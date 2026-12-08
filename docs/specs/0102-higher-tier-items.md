# 0102. Tier 3 and 4 items

**Date**: 2026-12-08
**Status**: Accepted

## Summary

You asked for the round 3 design's tier 3 (Unique) and tier 4 (Legendary) items
(https://claude.ai/artifact/KneYCAgj7s8Hs5QNEFgGk1). They build on Dota-like paths: some recipes take two
items, others a combined item plus two components.

## Requirements

- **AC-1 Recipes of two or three parts**:
  - `RecipeDef.inputs` holds 2 or 3 items.
  - The content index keeps `recipeByKey` (all recipes, by sorted inputs) beside `recipeByPair`
    (two-part recipes only: fusing on equip and item on item).
  - `buildsFrom` lists every input, and `buildsInto` gives each recipe's other parts (`others`).
  - The output tier is still one above the highest input.
- **AC-2 The items** (`forgedItems` in `src/content/items.ts`). Stats are the sum of the inputs' stats plus
  a little extra; each item's effect is its own, built only from existing effects, so there is no new
  battle code.

  | Item              | Tier | Recipe                                   | Effect                                                             |
  | ----------------- | ---- | ---------------------------------------- | ------------------------------------------------------------------ |
  | Stormcaller Pike  | 3    | Twinstrike + Mana Vial                   | lightning to the 2 enemies nearest the target, 40 magic            |
  | Briar Bastion     | 3    | Thorn Gauntlet + Iron Plate + Heartstone | taunts up to 3 nearby enemies for 2s at the start; reflects 40%    |
  | Rimelight Lantern | 3    | Frost Sigil + Focus Shard                | every 4s freezes the nearest enemy for 1s, plus 2 frost            |
  | Ember Heart       | 3    | Titan Heart + Focus Shard                | burns adjacent enemies for 2% of their max health a second         |
  | Sanguine Scythe   | 3    | Bloodfang + Whetstone + Quickfeather     | attacks sweep enemies next to the target for 50%, heal 25% of that |
  | Phoenix Plume     | 4    | Ember Heart + Second Wind                | revives once at 60% in a burst: 150 magic to adjacent enemies      |
  | Tempest Crown     | 4    | Stormcaller Pike + Rimelight Lantern     | every 3rd cast: 80 magic to every enemy, then a 1.5s freeze        |
  | Worldroot Aegis   | 4    | Briar Bastion + Runed Aegis + Heartstone | adjacent allies +30 armour; below 50% a 600 shield, once           |

- **AC-3 Making them**:
  - Two-part ones fuse on equip, as before.
  - Every recipe shows in the make list above the item bench. `craftItem` now takes `parts` (2 or 3 refs);
    the result takes the slot of the first part a unit carried.
- **AC-4 Art**:
  - The round 3 drawings are used, with purple Unique and gold Legendary frames; the Legendary backdrop
    has rays.
  - Tooltips name tiers 3 and 4 Unique and Legendary.
- **AC-5 Drops**: tier 3 and 4 items are only made, never dropped. A lord's item stays tier 2: elite tier
  1, plus 1.
- **AC-6 The bot** crafts any three-part item its warband can make, so `sim` measures them.

## Decision

- Numbers follow the round 3 card text, with these changes:
  - Briar Bastion's reflect goes from 30% to 40%, because Thorn Gauntlet already reflects 30%.
  - Tempest Crown's freeze is 1.5s, not 2s.
- Focus Shard keeps ability power until the planned AP removal.
