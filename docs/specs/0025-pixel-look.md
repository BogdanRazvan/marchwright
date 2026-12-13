# 0025. Pixel look: a switchable pixel art rendering of the battlefield (pilot)

**Date**: 2026-11-29
**Status**: Accepted (built 2026-11-30). Pixel won: it became the only look on 2026-11-30, and the ink look and its P toggle were removed

## Summary

You asked for a pixel art look on the existing 3D battlefield. This spec adds a second "look" next
to the ink look (spec 0017): the scene renders at about 360 pixels tall, snaps to a 32 colour
palette with a light dither, gets one pixel dark outlines, and is scaled up with hard edges. The
camera becomes orthographic (no perspective) and snaps to whole pixels so edges don't crawl. You
switch looks live with `P` or a top bar button. Ink stays the default until you've compared and
picked one. Only the battle and board view change; HP bars, numbers and all UI stay sharp.

## Context

> ⚠️ Premise note: three art pilots in a row were rejected (paper puppets 0020, sculptor 0023,
> forge 0024) because the models themselves looked poor. A pixel pass doesn't make models better,
> but at 360 pixels tall shape and colour matter more than surface detail, so it hides exactly the
> weaknesses those pilots exposed. The real risk is different: small units can blur into blobs, and
> two units of the same faction can become hard to tell apart. The toggle and the ink default keep
> this cheap to throw away, and readability is an explicit acceptance criterion (AC-7).

The battlefield is a Three.js scene in `src/render3d/BattleView3D.ts` drawn through an
`EffectComposer`: the scene pass, a second pass for effects (same depth), bloom, the output pass
(ACES tone mapping and sRGB), then the ink grade (muted colour, vignette, paper grain). Characters
and the arena are shaded by the ink patch (`INK_GLSL` in `src/render3d/ink.ts`): three flat light
bands plus hatching. Characters also carry inverted hull outline shells (copies of each mesh
pushed out along normals) from `models.ts`. HP bars, numbers and labels are an HTML overlay placed
with `camera.project`, and board picking uses a `Raycaster` from the camera.

The camera is a perspective camera (`BASE_FOV` 25) on an orbit the player turns and zooms
(`ORBIT_LIMITS`: distance 11 to 32). Automatic quality (spec 0018) lowers bloom, shadow size and
pixel ratio when frames get slow. The battle is CPU bound on draw calls (spec 0018), so any design
that draws the scene twice costs real frame time.

Pixel art made from 3D shimmers for three reasons: a perspective camera rescales everything as it
moves, a camera that moves by fractions of a pixel shifts every edge, and fine patterns (the ink
hatching, the paper grain) alias into flicker at low resolution. Any pixel look has to deal with
all three, and must not touch `src/core` (battles stay deterministic).

## Requirements

**User stories**:
- As the player, I want to flip the battlefield between the ink look and a pixel art look mid
  battle, so I can compare them on the same fight and pick one.
- As the player, I want the pixel look to stay readable: I can still tell units apart, read every
  HP bar and number, and drag units on the board.

**Acceptance criteria**:
- **AC-1**: Pressing `P` (when no text field has focus) or the top bar look button switches the
  battle and board view between ink and pixel live, with no reload and no restart of the battle.
  The choice survives a reload. The default is ink; if browser storage is unavailable or holds a
  bad value, the game starts in ink and does not crash.
- **AC-2**: In pixel mode the 3D scene renders at an internal height of about 360 pixels using a
  whole number scale `k` (every scene pixel is exactly `k` by `k` screen pixels) and is scaled up
  with no blur (nearest neighbour).
- **AC-3**: Every visible scene pixel in pixel mode is one of the 32 palette colours (checked by
  reading back a frame), with a light 4x4 ordered dither locked to scene pixels (one dither cell
  per scene pixel, not per screen pixel), so it doesn't crawl when the camera moves. Both team
  colours are palette entries.
- **AC-4**: Pixel mode keeps the ink light bands but turns off hatching, the paper grain and the
  inverted hull outline shells. Switching back to ink restores all three exactly as before.
- **AC-5**: In pixel mode every unit and prop has a one scene pixel dark outline around its
  silhouette (including where it stands on the floor), and lighter lines at depth creases inside
  the figure. The floor itself gets no outline at any camera pitch. Spell effects get no outline.
- **AC-6**: In pixel mode the camera is orthographic. At the default orbit it frames the board the
  same as the ink camera, including the widening on narrow windows. Camera moves and screen shake
  snap to whole scene pixels, and the idle camera drift is off. Zoom moves in 5 fixed steps across
  the current board's zoom range; one wheel notch is one step. Turning the camera still works
  (shimmer while turning is accepted). Switching look keeps the zoom as close as it can.
  (The zoom clause is replaced by spec 0026 AC-10: zoom changes the pixel size.)
- **AC-7**: Readability: in pixel mode, at the default zoom on a 1080p window, each unit stays a
  distinct shape with its team colour visible, and every HTML overlay (HP bars, damage numbers,
  labels, the damage meter) stays full resolution and sits on its unit (within one scene pixel).
  Clicking and dragging units on the board works as in ink.
- **AC-8**: Spell effects and bloom render inside the low resolution image and go through the
  palette, so glows become chunky pixel halos, not smooth overlays.
- **AC-9**: Character animation plays at the full frame rate, as today.
- **AC-10**: The library turntable and unit portraits keep the ink look in both modes.
- **AC-11**: With the CPU throttled 4x on the first battle of seed 424242 (spec 0018's method),
  automatic quality held at full, pixel mode's median frame time over 10 seconds is no worse than
  ink's.
- **AC-12**: `npm run check` passes, `src/core` is untouched and battle results don't change.

## Options considered

### Option 1: Pixelate the finished ink image

Leave the ink pipeline as it is and add one last pass that downsamples the final frame, maps it to
a palette and scales it up.

**Pros**:
- Smallest change: one shader pass, no camera or material work.

**Cons**:
- The hatching, grain and brushy shells are drawn at full resolution and then sampled down, so they
  turn into flickering noise.
- The perspective camera and sub pixel camera moves still make every edge crawl.
- Rendering at full resolution and then throwing it away saves no frame time.

### Option 2: A pixel render mode inside the battle view

The battle view gets a second pipeline: the scene and effects draw into a small render target,
bloom, grade, outlines and palette run at that size, and a final pass scales it up. Materials keep
the ink bands but read a shared switch that turns hatching off. An orthographic camera with pixel
snapping replaces the perspective one while the mode is on.

**Pros**:
- Fixes all three shimmer causes at the source.
- Cheaper per frame than ink (far fewer pixels shaded), with the same number of draw calls.
- Reuses every model, animation and effect; nothing new to model or license.

**Cons**:
- Touches the camera, the composer, the ink shader and the outline shells, so there's more to get
  right than in Option 1.
- Two pipelines to keep working while both looks exist.

### Option 3: Pre-rendered sprites

Render every character's animations from fixed angles into sprite sheets at build time and draw
them as flat sprites on the 3D board (the classic route for 3D made pixel art).

**Pros**:
- The most "real" sprite look, and artists could later paint over the sheets.

**Cons**:
- A new asset pipeline for about 150 units times every clip times every angle.
- Camera turning goes away, or needs eight or more angles per frame.
- Team tints, the hit glow and dissolve effects would all need new sprite versions.

### Option 4: Hand drawn pixel sprites

Commission or draw pixel sprites for every unit.

**Pros**:
- The highest ceiling for quality.

**Cons**:
- Needs an artist for every unit and clip, which this project doesn't have.
- Throws away the 3D battlefield entirely.

## Decision

**Chosen option**: Option 2: a pixel render mode inside the battle view.

The battle view gets a switchable pixel pipeline (low resolution target, ink bands without
hatching, depth outlines, 32 colour palette with ordered dither, nearest upscale) and an
orthographic, pixel snapped camera. It is chosen per player with `P` or the top bar, and ink is
the default.

## Rationale

The goal is a look you can judge on real fights, quickly, without throwing away the 3D board.
Option 1 is cheap but can't pass AC-3 or AC-6: the shimmer comes from the camera and the fine ink
patterns, not from the last pass, so you would be judging a broken version of the look. Options 3
and 4 might look better in the end, but they cost weeks of asset work before you can even see the
direction, after three rejected art pilots. Option 2 gives the real look in one pass of work and
is expected to be cheaper per frame (spec 0018 found the battle bound by draw calls; this adds
only full screen passes and hides the outline shells; AC-11 proves it).

Silhouettes come from a figure mask, not from depth. A depth jump test can't tell a unit's edge
from the floor itself: at low camera pitch the floor's depth changes fast between neighbouring
pixels and the whole floor would outline, while the small jump at a unit's feet would not. So
figure and prop materials write 1 into the scene image's alpha channel (the transparency channel,
unused by the final image), the floor and walls write 0, and the outline pass inks any background
pixel next to a figure pixel. This costs no extra draw. Depth is only used for the lighter inner
creases, inside the mask. A normal buffer would find more inner edges but means drawing the whole
scene a second time (about 1,300 draw calls); that is the follow up if creases look too flat.

The internal height is about 360, not exactly 360: a whole number scale `k` keeps every pixel the
same size. A fixed 360 on a 1000 pixel window would give pixels 2 and 3 screen pixels wide side by
side, which reads as a rendering bug.

## Feature design

**Data model sketch**: no game data changes. One player setting:
- `look`: `'ink' | 'pixel'`, required, default `'ink'`, held in the Zustand UI store and kept in
  browser storage under the key `marchwright.look`. Storage is read once at module start up and
  written on each toggle, both inside try/catch; anything other than `'pixel'` reads as `'ink'`.
  `BattleView3D` takes it as `opts.look` when created and through `setLook` afterwards.

**Tuning data** (`PIXEL` in a new `src/render3d/pixel.ts`, next to `INK`, the same pattern):
- `targetHeight: 360`
- `palette`: 32 hex colours in the game's tones: burnt blacks and the ink colour, warm greys,
  parchment, candle amber and orange, blood and dark reds, cold steel blues, moss and olive greens,
  stone and skin tones. Entry 0 is the outline ink. The two team colours (the player and enemy dot
  colours the overlay already uses, read from where the overlay defines them) are exact members,
  and a test asserts it.
- `ditherStrength`: about 0.35 of one palette step (light)
- `creaseDepth`: the inner crease threshold, in scene pixels of world size (so it behaves the same
  at every zoom step); `creaseColour`: a palette index
- `bloomStrength`, `bloomRadius`: bloom tuned for the low resolution (not the ink values)
- `vignette`: a softer vignette strength than ink's (a full strength vignette bands into big steps)
- `zoomSteps: 5`

**Pixel pipeline** (a second `EffectComposer` owned by the battle view, built lazily the first
time pixel mode turns on, resized with `setSize` on window resize rather than rebuilt, disposed on
`destroy`; while pixel mode is on the ink composer is not rendered):
1. A dedicated scene target, sized in exact pixels (`ceil(W / k)` by `ceil(H / k)`, composer pixel
   ratio 1), half float, no MSAA, with a `DepthTexture`. The scene pass, then the effects pass (no
   clear), draw into it. Figure and prop materials write alpha 1, the arena writes 0 (see
   Rationale). Effects don't write depth or alpha, so they are never outlined.
2. Bloom at the low resolution with `PIXEL.bloomStrength` and `bloomRadius`. When automatic quality
   turns bloom off, it is off in both composers.
3. Output pass (tone mapping and sRGB), then the ink grade with a new `uGrain` uniform set to 0,
   `uRes` set to the low resolution size, and the softer vignette. From here on everything works on
   final display (sRGB) colours.
4. Outline pass: samples the scene target's alpha mask and its depth texture directly (the
   original, not a ping pong copy). A pixel outside the mask with any of its 4 neighbours inside
   becomes palette entry 0. Inside the mask, a pixel whose depth (converted with
   `orthographicDepthToViewZ`) has a second difference over `creaseDepth` times the world size of a
   scene pixel becomes `creaseColour`.
5. Palette pass: adds the 4x4 Bayer threshold (indexed by the low resolution pixel coordinate)
   scaled by `ditherStrength` to the sRGB colour, then picks the nearest of the 32 entries by OKLab
   distance (a perceptual colour space; entries converted once on the CPU and passed as a `highp`
   uniform array).
6. Upscale pass: draws the low resolution image to the full drawing buffer with nearest
   filtering, pixel `(i, j)` covering screen pixels `k*i` to `k*i + k - 1`. The last column and row
   may be cut short by under `k` screen pixels at the right and bottom edge; every other pixel is
   exactly `k` by `k`.

**Ink shader switch**: a `mwHatchOn` uniform (1 in ink, 0 in pixel) read by the character patch in
`models.ts` and the world patch in `ink.ts`, scaling hatch strength. It is one uniform object per
battle view, so the library turntable and portraits keep hatching (AC-10). Changing a uniform needs
no shader recompile, so the switch causes no stutter. The outline shells are hidden with
`visible = false` (saving their draws): each unit's shell meshes are kept in a list as the unit is
built, `setLook` walks that list, and units created later (summons, spawns) read the current look
when built.

**Camera**: an `OrthographicCamera` built next to the perspective one, with near 1 and far 60. Each
frame it takes the same orbit (azimuth, pitch, the current eased distance) and position as the ink
camera, and its view box is `halfH = distance * tan(fovEff / 2)`, `halfW = halfH * aspect`, where
`fovEff` is the field of view after `fitLens` widens it for narrow windows. Order each frame: orbit,
then shake, then `lookAt`, then snap (move the camera along its own right and up axes so the target
lands on a whole scene pixel), then update its matrices, then place the overlay. The idle drift is
not applied in pixel mode. An `activeCamera` getter replaces direct use of `this.camera` in render,
`project` (overlay), `unitAt` and `setFromCamera` (picking); the field's type becomes the shared
camera type. Shadows are unchanged; slight shadow shimmer while the camera moves is accepted.

**Zoom**: in pixel mode the 5 steps are spread evenly over the board's `zoomLimits` (not the global
`ORBIT_LIMITS`); the default is the middle step. Wheel delta adds up, and each 100 units moves one
step (so trackpads don't skip). Switching look maps the current distance to the nearest step (into
pixel) or keeps it (back to ink).

**Switch**: one `keydown` handler in `App.tsx` toggles on `p` or `P`, ignoring repeats, any
modifier key, and events from inputs, text areas, selects and editable elements (a shared
`isTyping` helper). The top bar button lives in `TopBar.tsx` and shows only while a battle or board
3D view is mounted. Both work in the battle and the prepare (board) phase; on other screens the
hotkey still changes the stored setting.

**Value sourcing**:
| Action | Value produced / displayed | Source |
|---|---|---|
| Start up | current look | `localStorage['marchwright.look']`, else `'ink'` |
| Toggle (`P` or button) | new look | the other value of the current look; written back to storage |
| Pixel resize | scale `k` | `max(1, round(drawingBufferHeight / PIXEL.targetHeight))` |
| Pixel resize | low resolution size | `ceil(drawingBufferWidth / k)` by `ceil(drawingBufferHeight / k)` |
| Ortho framing | frustum height at default zoom | `2 * DEFAULT_ORBIT.distance * tan(BASE_FOV / 2)`, so it matches the ink framing |
| Each frame | ortho view box | `halfH = distance * tan(fovEff / 2)`, `halfW = halfH * aspect`; `fovEff` from `fitLens` |
| Zoom step `i` of 5 | wanted distance | spread evenly from the board's `zoomLimits.min` to `zoomLimits.max`; default is step 3 |
| Camera snap | world size of one scene pixel | `2 * halfH` / low resolution height |
| Camera snap | snapped position | the target projected on the camera's right and up axes (after shake and `lookAt`), each rounded to that world size |
| Palette pass | output colour | nearest entry of `PIXEL.palette` to the dithered sRGB colour, by OKLab distance |
| Outline pass | silhouette | alpha mask of the scene target (figures 1, arena 0) |
| Outline pass | crease | view depth from `orthographicDepthToViewZ`, threshold `creaseDepth` times world size of a scene pixel |
| Outline pass | outline colour | `PIXEL.palette[0]` and `PIXEL.palette[creaseColour]` |
| Automatic quality in pixel mode | which steps apply | bloom off and shadow size only; the pixel ratio step is skipped (resolution is fixed by `k`) |

**Key invariants**:
- Nothing in `src/core` or the battle result depends on the look.
- Every scene pixel on screen in pixel mode is a palette colour, and every scene pixel is `k` by `k`.
- HTML overlay and UI never go through the pixel pipeline.
- Ink mode renders exactly as before this spec (same passes, hatching on, shells shown).

**Security model**: not applicable (a local, per browser display setting).

**Configuration required**: none (no env vars or flags; the setting is in browser storage).

**Critical test scenarios**:
- Happy path: start a battle in ink, press `P`, the scene goes pixel with overlay still sharp and
  aligned, press `P` again, ink is back unchanged; reload keeps the last choice. Verifies **AC-1**,
  **AC-4**, **AC-7**.
- Pure helpers (unit tests): scale and size for 1080, 1440, 1000 and 600 pixel tall buffers; the
  five zoom distances for a board's limits and the wheel accumulator; snapping a position lands on
  whole scene pixels; the palette has 32 valid colours and contains both team colours; `isTyping`;
  a bad or missing stored value reads as ink, and a throwing storage reads as ink.
  Verifies **AC-1**, **AC-2**, **AC-6**.
- Frame readback: read a pixel mode frame and confirm every pixel is a palette colour and blocks
  are `k` by `k`. Verifies **AC-2**, **AC-3**.
- Board: in pixel mode, drag a unit to a new cell on the board. Verifies **AC-7**.
- Performance: spec 0018's throttled measurement in both looks. Verifies **AC-11**.
- Regression: `npm run check`, and the library and portraits look unchanged. Verifies **AC-10**,
  **AC-12**.

## Build plan

No build approach is recorded for this project, so the plan uses thin end to end slices (assumed):
the whole switch works first with a crude pixel image, then each part of the look is added.

1. Add the `look` setting (storage read and write, default ink), the `P` hotkey and the top bar
   button, and `BattleView3D.setLook`. Satisfies **AC-1**.
2. Add `src/render3d/pixel.ts` with `PIXEL`, the pure helpers (scale, size, zoom heights, snapping)
   and their unit tests. Satisfies **AC-2**, **AC-6**.
3. Build the low resolution pipeline (scene, effects, bloom, output, grade without grain, nearest
   upscale) and switch composers on `setLook`, including resize. Satisfies **AC-2**, **AC-8**,
   **AC-9**.
4. Add the shared `mwHatchOn` uniform to both ink patches and hide the outline shells in pixel mode.
   Satisfies **AC-4**.
5. Add the orthographic camera, `activeCamera`, zoom steps and pixel snapping for orbit and shake.
   Satisfies **AC-6**, **AC-7**.
6. Make figure and prop materials write the alpha mask, then add the outline pass (mask silhouette,
   depth creases). Satisfies **AC-5**.
7. Add the palette and dither pass, and tune the 32 colours on real battles of each faction.
   Satisfies **AC-3**, **AC-7**.
8. Check that the library and portraits are untouched, measure performance in both looks, and
   record the numbers in `docs/PLAN.md`. Satisfies **AC-10**, **AC-11**, **AC-12**.

## Consequences

**Positive**:
- You get to judge a real pixel art direction on real fights, with one key press between looks.
- The pixel path shades far fewer pixels, so it should run faster than ink on slow machines.
- No new assets, models or licenses.

**Negative / tradeoffs**:
- Two render pipelines and two cameras to keep working until one look is dropped.
- Camera turning shimmers in pixel mode, and the orthographic view loses the slight depth the
  perspective camera gives.
- Depth creases miss some inner edges (flat planes meeting at the same depth).
- Every figure and prop material must write the alpha mask; a material that misses it gets no
  outline in pixel mode.
- Fine details of the figures (faces, small props) disappear at 360 pixels tall. That is the point,
  but it also hides work done in specs 0021 to 0024.
- The 32 colour palette will need tuning by eye; team tints and faction colours that fall between
  palette entries will shift.

**Neutral**:
- `PIXEL` lives in `src/render3d` next to `INK`, like the ink tuning, not in `src/content`.
- A follow up decision is owed after the comparison: keep both, make pixel the default, or remove one.

## Follow-up

- [x] After you compare, decide: pixel becomes the default, both stay, or one is removed (a new spec
  or an update to this one).
- [ ] If inner outlines look too flat, add a low resolution normal pass (costs a second scene draw).
- [x] If pixel wins, extend it to the library turntable and portraits.
- [ ] Optional: stepped pose animation (sprite feel) and sub pixel camera smoothing (offset the
  upscale by the snapped remainder) if panning feels jerky.
