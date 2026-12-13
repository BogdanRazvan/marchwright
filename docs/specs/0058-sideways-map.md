# 0058: Sideways map, pick then march

**Status**: Accepted (built 2026-12-05)

Your call (design suggestions, map round 3, 2026-12-04): “C with E details, no extra fluff on the
map”. The act map runs left to right and fills the screen; picking a place shows what it holds in a
bottom dock before you march. Mockups: https://claude.ai/artifact/318BD9JbiW1ppNnPdNJKsq

## What changes (map screen only)

- **Sideways road:** floor 1 on the left, the boss on the right, columns top to bottom. The whole act
  fits the screen; no scrolling.
- **Nothing else on the map:** the key column, the warband plate and the synergy panel go. The top
  bar already shows floor, lives, gold and Warband (W), so the map adds no status pill of its own.
- **No labels:** the icons say what each place is; its name shows in the dock once picked (your
  call, 2026-12-04). No floor ruler.
- **Calm:** no halo pulse and no marching ants. Open places have a steady gold ring and glow; open
  roads are solid; the walked road stays red; the flag marks where you stand.
- **Pick, then march:** clicking an open place selects it (red ring). The bottom dock shows its icon,
  floor, name, rule, what follows (“Then: Shop or Event”), **March** (Enter) and **Cancel** (Esc).
  Before a pick the dock is one hint line. Clicking the selected place again also marches.
- **No tooltips:** everything the node tooltip said is in the dock.

## Not in this change

- The warband overlay, the top bar and the draft overlay.
- Map generation and the act data.

## Acceptance

- The whole act is visible at 1920×1080 with no scrollbar; floor 1 left, boss right.
- No legend, warband or synergy panel on the map screen. Spec 0059 adds small marks on the map
  (tolls, promise marks, faded closures; spec 0060 removed the bridges and the ravine band); nothing
  else.
- Clicking an open place selects it and fills the dock; March or Enter moves there; Cancel or Esc
  clears the pick (and Esc with no pick still opens the menu).
- Closed places are not clickable.
- `npm run check` passes (apart from failures already on the branch).

## Follow-up: whole window, one click (2026-12-05)

Your call: the parchment fills the whole window under the top bar, edge to edge, with no dock under
it. Clicking an open place marches there at once (Enter on a focused place does the same). Pointing
at it (or focusing it) shows a card beside it with what it holds, its toll, what it gives up and what
a watchtower saw. The pick hint and the warband notes sit small along the map's bottom edge.
