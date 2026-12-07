# 0080. Rebindable shortcuts, no key badges

**Date**: 2026-12-07
**Status**: Accepted

## Summary

You asked to remove the shortcut badges (the "L" on Character library) everywhere in the game and to add a
menu in Settings to rebind keys.

## What it does

- No button shows a key badge any more (title, top bar, menus, library, history, battle, testing area).
  The board's help panel keeps its mouse lines (click, drag, wheel) and drops the key lines.
- Every game key is an action in `src/ui/keys.ts` with a default, kept per browser
  (`marchwright:keys`): Character library L, Mute M (anywhere); Warband W, Item recipes R, Fight Enter (on a
  run); Normal speed 1, Fast speed 4, Pause Space, Skip S, Continue Enter, Damage report D (battle); Fight
  again R (testing area). Handlers call `pressed(e, action)`.
- Settings has a Shortcuts section: click a key, press the new one; Esc cancels. A key already used by an
  action that can fire at the same time swaps with it, and a line says what moved. "Reset shortcuts" puts
  the defaults back.

## Assumed

- "Remove shortcuts" means remove the badges; the keys still work.
- Esc is not rebindable: it always goes back. Tab and lone modifiers can't be bound.
- Battle speed keys 2 and 3 (which used to mean 4×) are gone; Fast speed is one key.
- Minigame prompts like "Loose (Space)" stay: they are the minigame's controls, not shortcuts.
- Anywhere keys clash with every group, so rebinding one may move keys in two groups.
