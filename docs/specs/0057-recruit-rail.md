# 0057: Recruit rail beside the board

**Status**: Accepted (built 2026-12-05)

Your call (design suggestions round 4, option G, 2026-12-04): the recruit row leaves the bottom
dock and runs diagonally along the board's lower-right edge, mirroring the 3D bench on the
lower-left. Inspired by Auto Chess: a big Lock and a big Reroll at the ends of the row.

## What changes (prep screen only)

- **Rail:** the 3D lineup view places a row of DOM slots along the board edge that meets the bench
  at the board's lowest corner (`BattleView3D.setRail`). From the bottom up: Lock, five recruits, Reroll.
  The slots follow the camera every frame, like the unit handles, so turning the board keeps them
  beside the edge.
- **Recruit card:** a portrait on its rarity colour (`rarityColors`), name, faction and class as
  icons only, price and owned count. Under each icon, pips show the trait's distinct units on your
  line against its next threshold: filled = on the line, ringed = this recruit adds one, hollow =
  still needed. The names stay in the tooltip and the aria label.
- **Level up:** a recruit whose purchase completes a merge shows a "★★ Level up" badge and a gold
  glow. The glow pulses only when reduced motion is off.
- **Lock and Reroll:** 72px round buttons. Lock is blue, or gold when locked; Reroll is red and
  shows its cost.
- **No Hide recruits:** the row is always shown while it exists. The S key and its help line go away.
- **Items:** float as round icons beside the bench (left of the board), not in a bar.
- **Corner:** +1 board slot, gold, Fight and help sit in the bottom-right corner.
- **Sell:** dropping a dragged unit on the rail sells it.

## Not in this change

- Synergy pips on the left synergy list.

## Acceptance

- The recruits, Lock and Reroll sit along the board's lower-right edge and never cover the bench.
- Each recruit shows only portrait, name, two trait icons with pips, price and owned count.
- A recruit that would evolve a unit shows the Level up badge.
- Lock toggles, Reroll rerolls, click buys, dragging a recruit onto a spot buys it there.
- `npm run check` passes (apart from failures already on main).

## Trial: option D, shop on top (2026-12-04)

Your call ("let's try D"): `RECRUITS_AT` in `BoardEditor.tsx` puts the same Lock, recruits and
Reroll in one glass band at the top centre, under the line pill. The board is framed below it
(`insetTop`) and opens one zoom level further out, so the board and bench are fully clear. Items
(or the picked unit) sit in the top band, right of Reroll (your call, 2026-12-04). A unit dropped on the band is sold. Set
`RECRUITS_AT` to `'edge'` for option G.

## Follow-up: the shop uses the same band (2026-12-04)

Your call ("this screen was not updated"): `ShopScreen` drops its Wares dialog and passes its offers as
the `rail`, so it gets the same top band as the prep screen. Units are `RecruitCard`s (trait pips,
Level up badge, drag to a spot); components are `ShopItemCard`s of the same shape on their tier
colour. Reroll ends the row (no Lock: the shop has none), Leave sits in the corner. Hide wares and
the S key are gone.

## Follow-up: line highlight and upgrade names (2026-12-05)

Your call: hovering (or focusing) a recruit card, in the shop or before a fight, rings every unit of
its evolution line you own, on the line and the bench, in pulsing gold (`useHoverLine` and `lineOf`
in `src/ui/hoverLine.ts`, `BattleView3D.setLineMarks`). The unit tooltip names its Downgrade (what it
evolves from) and Upgrade (what it evolves into); the library keeps its own lineage band.
