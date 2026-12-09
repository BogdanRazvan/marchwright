# 0107. The hoard has to be earned

**Date**: 2026-12-09
**Status**: Done

## Summary

The hoard at the end of a risky detour (spec 0060) paid too much for too little risk: losing a fight only
costs health, the detour's fights pay their own rewards, and the prize was shown before you committed.
Four changes, all yours (2026-12-09):

- **A. Smaller gold:** `hoard.gold` 12 to 8, `hoard.goldPerFloor` 1.5 to 1 (16 gold on floor 8, 28 on
  floor 20, was 24 and 42).
- **B. All or nothing:** losing any fight on a risky detour marks its hoard `lost`; arriving at a lost
  hoard offers only "March on".
- **C. Hidden prize:** the map card says the prize is hidden until you get there (or lost). The prize
  is still rolled with the map; a watchtower that scouts the hoard shows it.
- **D. A rare unit:** the unit prize is `hoard.unitRarity` (2, Rare) instead of the prisoner rarity
  (Unique in act 1, Legendary in act 2), which matches what the label always said.

## Acceptance criteria

- AC-1: a lost fight on any place of a risky branch sets `lost` on that branch's hoard node.
- AC-2: a lost hoard rolls `{ kind: 'hoard', lost: true }` and pays nothing, even if a watchtower saw it.
- AC-3: the map card never names the prize kind; the place tooltip and the branch blurb say the prize
  is hidden and lost with a defeat.
- AC-4: the unit prize has rarity `hoard.unitRarity`.
- AC-5: the bot takes a risky branch on health alone (it can't see the prize).

Tests: `tests/hoard.test.ts`.
