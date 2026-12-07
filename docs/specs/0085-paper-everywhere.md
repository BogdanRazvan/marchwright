# 0085. The paper look everywhere

**Date**: 2026-12-07
**Status**: Accepted

## Summary

You asked to drop the black and gold design wherever it remained and use the title screen's paper
look (specs 0079, 0083) across the whole game: vellum, paper plaques and ink.

## What it does

- One set of tokens on `body` in `src/ui/styles.css`: `--pm-paper`, `--pm-paper-solid`,
  `--pm-paper-hi`, `--pm-ink`, `--pm-edge`, `--pm-red`, `--pm-shadow`. The shared UI tokens are
  redefined from them: `--parchment` is the ink of text, `--ink`, `--night`, `--slate` and
  `--surface-leather` are paper, `--gilt-*` are ink edges, `--gold` a deep gold kept for coins and
  wins. `theme.ts` keeps its dark palette for the 3D scene and the generated art.
- Shared pieces turn to paper for every screen: the stage and overlays (vellum with a soft vignette),
  `.plate`, the top bar, tooltips, toasts, menus, settings, modals, the battle HUD (title, team bars,
  controls, synergy chips, unit inspector, damage board, outcome card), the prepare screen (dock,
  shop dialog, recruit cards, item strips), the warband table, the library and the recipe book.
- Buttons are paper labels; the main action is solid ink with paper text; clearing ones carry the red
  rule. Chosen tabs, toggles and sliders are ink. Lock is a paper seal (ink when held), Reroll the
  notice's red. Inputs and selects are off-white fields.
- Keyword, damage-type and stat colours are deepened to read as ink on paper.
- The 3D bench shelf is a paper slab with an ink rim (`BattleView3D.buildBench`).
- The testing area's paper overrides (spec 0083) are folded into its base rules; the title,
  muster and gold pill no longer redefine the tokens.

## Assumed

- The ink wipe between screens stays ink (now the sepia ink, not black): it is the ink motif.
- Gold stays for coins, prices and wins; the evolve highlight on a recruit card keeps its gold glow.
- Unit, item and trait art is unchanged.
