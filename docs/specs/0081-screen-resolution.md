# 0081. Screen resolution in Settings

**Date**: 2026-12-07
**Status**: Accepted

## Summary

You asked for support for multiple resolutions in Settings.

## What it does

- Settings → Graphics has a Resolution list: Window (default: the window's own pixels), 1280 × 720,
  1600 × 900, 1920 × 1080, 2560 × 1440, 3840 × 2160. Its hint says what the choice means on this screen
  (scaled up and softer, or scaled down and sharper) and shows the window's own size.
- The 3D view draws that many lines top to bottom and scales the image to the window
  (`resolutionRatio` in `src/render3d/graphics.ts`, used by `BattleView3D.fitResolution`), within twice
  the quality level's cap.
- The old 50/75/100% control stays, renamed Render scale; it multiplies on top of the resolution.

## Assumed

- A browser game can't change the monitor's mode or the window's size, so the resolution sets the pixels
  the game draws, scaled to fill the window (as fullscreen games do at a lower resolution).
- The menus and map are drawn as text and vector shapes and stay sharp at any resolution; the
  resolution applies to the 3D board and battle.
- The stage stays 16:9; other aspect ratios are not offered.
