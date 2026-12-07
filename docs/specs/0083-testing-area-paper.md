# 0083. Testing area: the title screen's paper look

**Date**: 2026-12-07
**Status**: Accepted

## Summary

You asked to drop the Testing area's look (near-black panels, solid gold buttons) and use the title
screen's design (spec 0079): vellum, paper sheets and ink.

## What it does

- The setup screen sits on a vellum wash with a soft vignette; every panel is a paper plaque with the
  title screen's edge and drop shadow (`--pm-paper`, `--pm-ink`, `--pm-edge`, `--pm-red`).
- Inside `.overlay.testing` the shared text tokens (`--parchment`, `--dust`, `--faded`, `--gilt-*`,
  `--gold`) turn to ink, so lists, stats, tables and tooltips' inline stats read on paper without
  restyling each component.
- Buttons are paper labels. The main action (Close, Watch fight) is solid ink with paper text; the
  clearing ones (Clear enemy/your side, Remove) carry the red rule of the title's notice.
- Tabs and star filters: the chosen tab is ink. Inputs and selects are the seed strip's off-white field.
- The board halves are tinted paper (blue yours, red the enemy's); the picked cell has an ink ring.
- Trait chips become paper chips edged in the trait's tint; damage and keyword colours are deepened to
  read on paper.
- All of it lives at the end of `src/ui/testing.css`, scoped to `.testing`. The test fight
  (`.testing-fight`) keeps the battle HUD, as in a run.

## Assumed

- Only panels and buttons change; no act map behind the Testing area (it would compete with the board).
- Other screens keep their buttons; only the Testing area changes.
