# 0100. Item bench

**Date**: 2026-12-08
**Status**: Accepted

## Summary

The item bench before a fight was a 4 × 2 grid of icons: combining two loose items needed a click, a
second click and a modal, what an item builds into sat in a hover tooltip, and dragging an item gave no
sign of where it could go. You asked for one simple way that works: upgrade items, see what they upgrade
into, and drag them straight onto characters, with icons rather than text for the other items.

## Requirements

- **AC-1 Upgrades row**: under the item grid, one chip per combine your loose items allow, drawn as
  icons only: `[a] + [b] → [C]`. Clicking a chip combines at once (no modal). With no combine there is
  no row.
- **AC-2 Item card**: picking an item shows a small card under the grid: its icon and name, then
  `[a][b]` it is built from, then each `[+ other] → [result]` it builds into. An `other` you hold (loose
  or on a unit) is lit; one you lack is faded.
- **AC-3 Drag to characters**: dragging an item lights the units it fuses with (the result's icon on
  them, as a picked item does). Dropping it on a unit equips it; on a unit holding one recipe partner it
  fuses straight away; with two or more possible partners the Fuse modal asks which. A full unit says
  "Item slots full".
- **AC-4 Item on item**: dropping an item on another loose item, or picking one and clicking the other,
  combines them when they make something, with no modal; otherwise the click just picks the other item.
- **AC-5**: `inventoryUpgrades` in `src/core/run/items.ts` lists the loose pairs that combine, one per
  distinct pair of item ids, and is unit tested.

## Decision

The 'full' layout's item strip (`BoardEditor`) gets the row and the card; the core helper is pure.
The Combine modal goes; the Fuse modal stays only for the case with several partners.
