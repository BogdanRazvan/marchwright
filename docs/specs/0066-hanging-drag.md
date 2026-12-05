# 0066. Hanging drag: a unit dangles from the cursor while you carry it

**Date**: 2026-12-06
**Status**: Accepted (decisions marked Assumed were taken in an unattended run, to ratify)

## Summary

Dragging a unit (from the board, the bench, a recruit card or an offer card) used to show the browser's drag
image: a still snapshot of the figure, held by its feet. Now the cursor holds the unit by its middle; it
tilts as you move (its feet trail), kicks its legs (its own run loop) and settles upright when you stop. The unit
leaves its spot while carried and drops back in with the board's landing bounce wherever you let go.

## Decisions

- **A custom drag image (Assumed).** Browsers draw `setDragImage` as a still bitmap, so the drag image is made
  blank (a 1×1 transparent gif) and `HeldUnit` draws the unit in a fixed layer on `document.body`, following the
  cursor from `dragover` (capture, on window). The native drag and drop (data, drop targets, lit spots, selling)
  is unchanged.
- **One motion for every unit, each with its own frames (Assumed).** The request's "for each of them" is read as
  every unit gets the dangling effect: the swing is shared, the figure plays the unit's own `run` sprite loop
  (legs kicking in the air; riders gallop). Units drawn as 3D models (the siege machines) idle.
- **Physics.** The grip follows the cursor through a fast spring (smooths `dragover`'s uneven rate); the figure is
  tilted about the grip by a damped spring driven by the grip's acceleration, plus a slight trail against the
  grip's speed and a slow breathing sway. Tilt capped at about 29°.
- **Held by the middle** (your note, 2026-12-06; replaced the cord it first hung from). The cursor sits halfway
  between the figure's head and feet: a sprite measures them (`spriteSpan`, `src/ui/spriteStage.ts`), a 3D
  model uses fixed shares. The tilt turns about the cursor, so it stays on the figure's middle.
- Numbers in `HOLD`, the step in `swingStep` (`src/ui/hold.ts`).
- **Leaving the spot.** `BattleView3D.setLifted(key)` hides the carried unit; clearing it replays the drop-in
  (`spawnAt`), so the unit lands where it was put, or back home on a cancelled drag. Its star pips and item
  chips hide with it.
- **Reduced motion.** Under `prefers-reduced-motion` the figure stays upright and still, no tilt, no kicking.
- **The cursor picks the spot**, as the drop point always was; the board's lit tile shows where the unit lands.
  No ground shadow under the figure, since it would point at the wrong square.
- **A drag that never reports its end.** `dragend` is also heard on the source itself (still fires if React
  unmounted it mid-drag), and any pointer press ends a hold. A fight clears the lifted unit; a lifted unit's
  rings leave with it.
- Items keep the browser's drag image.

## Acceptance

1. Dragging a unit from a board square, a bench slot, a shop recruit card and an offer card shows the unit
   held by its middle under the cursor, tilting with the motion; no snapshot image.
2. Dropping still places, swaps, buys and sells as before; lit spots still show.
3. The carried board unit is gone from its spot during the drag and lands with a bounce on drop or cancel.
4. `npm run check` passes.
