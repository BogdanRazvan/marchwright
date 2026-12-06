# 0064. Scout's report tooltips and a clickable legend

**Date**: 2026-12-05
**Status**: Accepted

## Summary

Pointing at a place on the act map shows the scout's report on it: a short line in the scout's voice
saying what you do there and what it pays, then what it can give and cost as word chips. Every place
answers, not only the ones you can march to. Each kind in the legend is a button: pointing at it shows
the same report for the kind, and clicking it lights every place of that kind and fades the rest.
Picked from thirteen options on the design comparison page (map tooltips, round 1, option J,
2026-12-05). The user asked to leave out the “Leads to” and “You skip” lines.

## What changes (map screen only)

- **The card** is parchment, not the dark plate. It holds:
  - the scout's badge (the watchtower icon), “Scout’s report”, then the kind and where it stands: “You are
    here”, “You can march here now”, “You marched through here”, “Next floor”, “N floors ahead”, or “Out
    of reach from here”;
  - the scout's line in quotes (`scoutLine` in `src/ui/format.ts`); counts in it come from the config
    (treasure's component choices, the siege's waves) and the boss line follows `run.loss.boss`;
  - chips: `+ Gold`, `− Health` and so on (`placeGains`, `placeRisks`); the sign carries the meaning,
    the colour backs it;
  - when there is one: the hoard's prize, the place's promise mark (bounty, caravan, quest camp), the toll
    on the road there, and what a watchtower saw;
  - on a place you can march to: “Click to march →”, or why you can't.
- **Gone from the card:** the old token art, “Floor N”, the lane theme and branch lines, “Then:” and “Gives
  up:”. The places a pick gives up still fade on the map (spec 0059).
- **Every place ahead or walked** shows the card under the pointer; places behind you that you skipped do
  not. Only the places you can march to are buttons (keyboard focus shows their card).
- **The legend** says “Point at a kind to read it · click to light it up”. Each kind is a pill button
  (pressed state dark); hover or focus shows the report for the kind with “N on this map”, a click lights
  its places (the rest fade to 18%, except the places you can march to now, which never fade) and a second click, or Esc, shows them all again.
- **Esc** first clears a lit kind or an open card; with nothing open it still opens the game menu.

## Not in this change

- Map drawing, places, roads, marks and the hint text.
- Touch: a tap on a place you can march to still marches at once.

## Acceptance

- Pointing at any place but the skipped ones behind you shows the scout's report with the right status.
- The card has no “Leads to”, “Then”, “You skip” or “Gives up” line.
- Hovering or focusing a legend kind shows its report and count; clicking lights exactly the places of
  that kind; clicking again or Esc clears it without opening the menu.
- No number in the scout's lines is typed by hand.
- `npm run check` passes.
