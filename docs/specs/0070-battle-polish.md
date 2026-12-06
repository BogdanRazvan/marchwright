# 0070. Battle polish: smoother frames, weightier hits, air and light, graphics settings

**Date**: 2026-12-06
**Status**: Accepted (decisions marked Assumed were taken without asking, to ratify)

## Summary

You picked A, B, C, D, E, G, H, I, J, M and N from the design suggestions round "smoother and better
looking". The fight now runs off the render path, figures glide between cells instead of hopping by sprite
pixels, steps have weight, and hits land with a directional jolt, a shockwave and numbers that arc. The menu
has a Graphics section. Arenas get light, air, weather and a colour grade. Screens change through an ink wipe,
and the board flows into the fight.

## Parts

### A. Smooth core

- **Simulation in a worker.** `src/ui/sim.worker.ts` builds its own game context and runs `simulate`;
  `useSimulation` (`src/ui/simulation.ts`) posts the input and returns null until the result arrives. The
  battle is deterministic, so the result matches the main thread's. Without workers it runs in a later task;
  a worker that never answers falls back after 4 s. The battle view is made in parallel and starts when both
  are ready.
- **Overlay by transform.** Health bars, their shield and mana fills, the progress bar and floating numbers
  move with `transform` (no layout per frame); the bar layout reuses one vector.
- **Effects pooled ahead.** `Fx3D.prewarm` fills the ring, slash, bubble and beam pools before the scene's
  shaders are compiled, so the first heavy blow allocates and compiles nothing.
- **Every arena warmed.** After the first warm-up, `BattleView3D.warmArenas` opens each other arena off
  screen once, in idle moments and only while no real view is open.
- **Sprite canvases.** UI figures keep their size from a ResizeObserver (no layout read per frame) and skip
  their frames while off screen (IntersectionObserver).
- **Quality.** The shadow map starts at 2048. Auto quality measures 3 s windows and steps down under ~36 fps
  and back up over ~55 fps, waiting 15 s after a drop before trying (`nextLevel`, `src/render3d/graphics.ts`).
  Levels: 2 full; 1 no bloom, at most 1.5x resolution; 0 also a 1024 shadow map and at most 1x.

### B. In-between frames

Sprite frames stay at 16 fps. Figures are placed on whole screen pixels instead of whole sprite pixels, so a
walk glides between sprite pixels while the art stays in square blocks (`SpriteCard.place`, `snap`).

### C. Weighted steps

- A walk eases in from rest and out to rest; between the cells of a chained walk the speed carries straight
  through, so long walks never stutter (`weightedStep`, `src/render3d/motion.ts`).
- Sprites lean into a walk the pixel artist's way: each row above the feet shifts by whole sprite pixels
  (`uLean` in the sprite shader). A small hop per cell (`stepBob`).
- A dust puff and a faint ring when a walk comes to rest.

### D. Ink wipe between screens

`ScreenWipe` (`src/ui/components/ScreenWipe.tsx`): when the run moves to another screen, the new one opens
through a hole in the ink growing from where you last pressed (the middle for a key) over 420 ms, eased in and
out, with a soft 70 px edge. Reduced motion: a 150 ms fade. Placement into its fight has no wipe (E).

### E. One continuous scene

- **Fight!** (button or Enter, `startFight` in `src/ui/fightHandoff.ts`): the recruit band, rail, dock and
  side card slide off the board over 240 ms, then the fight starts.
- The fight opens on the lineup's camera, turn and zoom (as before), and now also on the lineup's framing
  between its panels, which eases to the battle's centre (`introInset`).
- While the fight is simulated, both lineups already stand on the board (`BattleView3D.preview`); the
  battle's units replace them in place, with no drop-in. The screen behind the canvas is the arena's colour.

### G. Hits that land

- The camera jolts along the blow and rings down (`kick`): a cosine along the blow's screen direction with a
  smaller wobble across it, decaying over about half a second. The biggest jolt still ringing wins.
- Heavy blows and kills add a pale shockwave ring at the feet and a stronger white flash on the body.
- Damage numbers follow their unit, rise in an arc that falls off to the side, pop in and fade, all on the
  effects clock: pause holds them, speed hurries them. Crits are gold with a dark edge and stay longer.
- The health bar keeps a pale ghost chunk of the health just lost, held about 0.3 s, then drained; healing
  pulls it up at once.

### H. Battle director

A layer over the player's own orbit (`src/render3d/director.ts`, `DIRECTOR`):

- **Opening sweep:** during the countdown the view swings 14° round and back (`sweepAt`), so it starts and
  ends on the view the board was placed in (E).
- **Cast nudge:** a cast slides the look point a fifth of the way toward the caster for about 1.3 s, at most
  every 2.5 s.
- **Final blow** (the fight's last fall, `finalBlow`): battle time eases down to 0.3x over the 0.45 s
  before it and holds 0.7 s after; letterbox bars slide in under the HUD and stay until the fight ends; the
  canvas and its overlay push in to 1.09x about the falling unit (a CSS scale, so the pixel grid is untouched).
- Any drag or wheel hands the camera back for the rest of the fight. The menu's Director camera turns it off;
  reduced motion turns it off too.

### I. Air and light

Per arena in `ATMOSPHERE` (`src/render3d/atmosphere.ts`), built by `buildAir` in `arenaLife.ts`:

- **Low fog** hugging the ground around the board (the board stays clear through the existing clearing
  mask). Your note: the fog and horizon glow were too strong in the suggestions, so every fog sheet, the
  arenas' own fog banks included, is cut to under half and capped at `AIR_MAX_OPACITY` (12%).
- **Horizon glow:** a soft additive gradient along the far horizon, in the arena's colour, at 6 to 10%.
- **Light shafts** where light falls in (dungeon, frost hall, glade, ruins), at 40% of the cathedral's.
- **Motes** drifting in the light where the arena had none.

### J. Graded arenas

- A colour grade per arena in the pixel grade pass: lift, gain and saturation (`uLift`, `uGain`, `uSat`).
- Contact shadows from the depth (`PixelAoShader`): eight taps around each pixel; nearer surfaces within a
  short range darken it, so walls meet the floor and props stand in their own shade. On at medium quality
  and up; sprites pass as drawn.
- The vignette is a little stronger (0.15 to 0.24 of the ink grade's) and dithered by one step, so its
  gradient never bands.

### M. Weather and life

A shared wind (`windDrift`, `windSpeed`): a slow drift with gusts about every 12 s, as a pure function of time.
Ash flakes tumble down through the ember pit's heat; leaves in two shades sweep across the glade with
fireflies under them; the frost hall's snow rides the gusts. The mire's marsh lights gain fireflies.

### N. Graphics settings in the menu

A Graphics section on the settings screen: Quality (Auto, Low, Medium, High), Resolution (50%, 75%, 100%),
Frame cap (30, 60, Off), Director camera, Reduce motion. The 3D views read them from `GRAPHICS`
(`src/render3d/graphics.ts`), which `src/ui/settings.ts` keeps in step, so the renderer never imports the UI.
A change applies to open views at once. Reduce motion (or the system's setting) cuts shake to 30%, drops
hitstop, halves particles, stops the number arcs and the step hop, and turns screen wipes into fades.

## Decisions

- **Assumed:** the worker builds the default content (`createGameCtx()`), as the store does. A game with
  other content would need the context passed in.
- **Assumed:** sprites lean by shifting rows (a staircase), not by rotating the card, which would smear the
  pixel art. 3D models keep their own lean.
- **Assumed:** the arrival puff only shows when a walk ends, not at every cell; footsteps already puff.
- **Assumed:** the per-arena "LUT" is a lift, gain and saturation grade (the same look a small LUT gives,
  without a texture per arena), and "GTAO" is a light depth-only occlusion pass (full GTAO renders the scene
  again for normals: too costly next to the pixel pipeline).
- **Assumed:** the wipe opens the new screen from the pressed point rather than first covering the old
  one: covering first would hold the old screen while the run has already moved on (its screens read the
  new state), or delay every action.
- **Assumed:** "without rebuilding the view" is met by continuity, not one shared view: the battle view is
  a new one on the pooled, warmed renderer, opening on the lineup's exact camera with the lineups in place.
  Sharing one view across both screens would merge the lineup and battle modes; not worth the risk.
- Frame cap: a frame is skipped until the cap's interval has passed (2 ms slack, so 30 on a 60 Hz display
  draws every other frame). Auto quality judges frame times against the cap's own pace.

## Acceptance

1. A battle opens with the arena loading while the fight is simulated; playback is unchanged.
2. Walking figures glide and lean, stop with a puff; hits jolt the camera along the blow; numbers arc, crits
   gold; health bars leave a draining ghost chunk.
3. Each arena shows its air, grade and weather; no fog sheet or glow covers the board or the HUD.
4. The settings screen's Graphics section changes quality, resolution, frame cap, director and motion live.
5. `npm run check` passes.
