# 0082. 16:10 and 21:9 resolutions

**Date**: 2026-12-07
**Status**: Accepted

## Summary

You asked to add 16:10 and 21:9 resolutions next to the 16:9 ones (spec 0081).

## What it does

- Settings → Graphics → Resolution lists Window, then by shape: 16:9 (1280 × 720 to 3840 × 2160), 16:10
  (1280 × 800, 1440 × 900, 1680 × 1050, 1920 × 1200, 2560 × 1600) and 21:9 (2560 × 1080, 3440 × 1440,
  5120 × 2160). Resolutions are stored as "WxH"; a 16:9 height saved by spec 0081 reads as its 16:9 size.
- A resolution whose shape differs from the window plays in the largest box of that shape, centred, with
  dark bars on the other sides (`frameIn` in `src/render3d/graphics.ts`; `Stage` sizes its viewport to it,
  and `useWindowFrame`, the map box and the 3D resolution all read that frame). Window keeps the whole
  window.
- The hint names the window's size, the drawn size, and where the bars go.
- The title screen fills the whole frame, like the map and the fight.
- The menu backdrop no longer blurs: inside the scaled stage Chrome mirrored the blurred image past the
  scaled edge (copies of the title showed behind Settings). It dims a little more instead.

## Assumed

- The 16:9 screens (prep, shop, menus) keep their 16:9 layout inside a 21:9 frame, with the frame's ground
  at the sides; the map, the fight and the title fill the frame.
