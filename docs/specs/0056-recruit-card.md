# 0056. Recruit card: only what the choice needs

**Date**: 2026-12-04
**Status**: Accepted

## Summary

The prep screen's recruit row shows each offer as a small card with five things: portrait, name,
faction and class tags, cost, and how many copies you already own. Rarity, stars, styles and the
passive leave the card; they stay in the hover tooltip. Picked from the design suggestions page
(round 2, option J): https://claude.ai/artifact/2kRUZBkq34Er4HGrv9dgkC

## Decisions

- New `RecruitCard` in `src/ui/components/info.tsx`; `UnitCard` stays for the shop, rewards and
  evolutions.
- Footer pill: `cost · ×owned` (`New` when you own none). Owned counts line and bench together.
- A recruit that completes a merge gets a gold border and an `Evolves` badge on its portrait.
- A bought offer dims and its pill reads `Recruited` (no diagonal stamp).
- Cards are 148 design px wide at full scale (the old dialog zoomed cards to 0.56, which put text
  below the 16px floor). The panel stays at the top of the board, now shorter.
- The dialog's instruction sentence moves into the controls help (`?`): click to add, drag to place.

## Not in this change

- (Changed in spec 0057's follow-up: the shop now uses `RecruitCard` too.)
- (Done in the follow-up below.) Merging the Selected and Items plates, and moving the panel next to the bar.

## Follow-up: one bottom dock (2026-12-04)

Your call: the recruit offers, the Items panel and the action bar become one dock at the bottom of the
prep and shop screens; the Selected panel is gone.

- Dock (`.prep-dockbar` in `BoardEditor`): offers on top, then one row with your items (or the
  picked unit) on the left and the controls on the right. Fixed width, so it does not jump.
- Picked unit (`UnitStrip`): portrait, name, its items (click one to take it off) and Sell with a
  confirm. Dropping a dragged unit on the dock sells it.
- The board is centred above the dock (`insetBottom` on the lineup view). Its zoom is fitted to the
  open dock (`fitInsetBottom`), so hiding the offers recentres the board without the pixel look's
  whole number zoom jumping a step.
- Stage overflow is `clip`: a focused control near the edge had scrolled the stage out of place.
- The warband screen keeps the old Selected panel.

