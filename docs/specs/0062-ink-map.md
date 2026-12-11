# 0062. Ink map: stamps, roads and bridges, a legend, no top bar

**Date**: 2026-12-05
**Status**: Accepted

## Summary

The act map reads as an inked chart. Places ahead are sepia ink stamps, and only the places you can
march to (and the ones you have walked) are coloured wax seals. Roads are drawn as roads and footpaths,
with plank bridges where a road crosses from one lane to another. A legend along the bottom names every kind of place on the
map. The top bar is gone from the map screen: the run's status is written in the top-left margin, and the
Warband, Library and Recipes buttons are ink tabs top-right. Picked from twenty options on the design
comparison page (round 2, option F, 2026-12-05). The user asked to drop the gold rings around the
places you can pick and to draw the paths as roads, paths or bridges.

## What changes (map screen only)

- **Places:** a place you can march to, a place you walked, and the place you stand on are wax seals
  (spec 0061). Every other place is unpressed wax (round 5, option A, 2026-12-05): a matte drop of the kind's colour
  (60%) in the seal's own wobbly outline at 0.86× size, a pale rim catching the light, the glyph in sepia; no ring, pin
  or pressed disc. Marching presses it into a seal. The legend's marks match.
  Places you passed and did not take stay faded.
- **No gold ring:** the open places carry no ring. They are the only coloured seals ahead of you, and
  they breathe gently (3 s, 6%) unless the player prefers reduced motion. Pointing at one lifts it.
- **Roads**, by state:
  - out of where you stand: a dirt road, inked edges with a sand fill and a gold centre line;
  - walked: the same road with a red ink trail;
  - still reachable: a dashed footpath in sepia;
  - the rest: a faint dotted footpath.
- **Bridges:** a road that crosses from one lane to another (spec 0060's crossings) does so on a small
  plank bridge halfway along, drawn along it in the same state as its road. (The generator never makes
  two roads cross each other, so bridges mark the lane crossings instead.)
- **Margin status:** top left, handwritten on the parchment: act name, floor of the run, a progress
  line, health (still a `meter`), gold, the caravan cart when you carry one, team size. Top right: ink
  tabs for Warband (W), Library (L) and Recipes (R), then the seed.
- **Legend:** along the bottom edge: “Legend”, then each kind of place on this map as its unpressed wax drop
  and name. It leaves the bottom right corner to the menu and sound buttons.
- **Where you stand** (round 3, option A, 2026-12-05): no ring around the seal. A swallowtail pennant
  in ink red on a brass pole rises from the seal's own pin, with a gilt knob; its cloth ripples (an
  SVG morph of the outline, 1.6 s) and hangs still under reduced motion. Walked places keep a thin,
  faint red ring. The seal is also circled by hand in red ink (round 3, option C, added the same day):
  a loose loop that overshoots its start and draws itself in (420 ms) as you arrive.
- The hint reads “Click one of the coloured wax seals on floor N to march there.”

## Round 4: campaign arrows (2026-12-11)

Picked from twelve options (round 2 of the place redesign, option J). It replaces the marks above for places,
open roads and where you stand, on the act map only (`src/ui/components/CampaignMap.tsx`, `campaign.css`):

- A red arrow sweeps from where you stand to each place you can march to, its point on the place's rim
  (`arrowPath`). On the first floor it comes in from the map's edge. Pointing at a place quiets the other arrows.
- A place you can march to is a white target with a red ring, named under it with its toll if it has one.
- Where you stand is a flag marked “You”. Walked places are red dots on a red line.
- Every other place is a small cream dot, and the land is a little paler.

## Not in this change

- Map generation, lanes, act data, the card, tolls and marks.
- Other screens: everything that showed the top bar besides the map still shows it.

## Acceptance

- On the map screen there is no top bar; health, gold, team, floor and the three panel buttons are in
  the margins and work (the keys still work too).
- Only open, walked and current places are wax; every other place is a matte, unpressed wax drop; no gold ring.
- Roads out of where you stand are dirt roads, walked roads carry a red trail, reachable roads are
  dashed paths, the rest dotted; a road between two lanes carries a bridge.
- Where you stand carries the waving pennant and the red ink loop, not the old ring; walked places a faint thin ring.
- The legend lists exactly the kinds of place on this map.
- `npm run check` passes.
