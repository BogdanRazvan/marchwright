# 0026. Pixel sprite characters (pilot)

**Date**: 2026-11-30
**Status**: Accepted (built 2026-11-30; the whole roster followed in spec 0027)

## Summary

You asked for the characters to be rebuilt from the ground up for the pixel look (spec 0025), not
the 3D models pixelated. This spec makes each character real pixel art: hand-placed pixel parts
(head, torso, arms, legs, weapon) posed into 6 to 10 frames per animation at about 16 frames a
second, drawn about 44 pixels tall in the chunky, outlined style of the archer you shared, with cloth in your team colour, as flat cards that always face the camera. The pilot is Marshal,
Archmage and Genin; you approve a preview sheet of all three before they enter battle, and the rest
of the roster follows only after you approve the look in battle. Zoom in the pixel look now makes
pixels bigger or smaller, so sprites are never resampled.

## Context

> ⚠️ Premise note: the last three character pilots (0020, 0023, 0024) were rejected because the art
> fell short, and this one also rests on art made in code. The difference is the medium: a 40 pixel
> sprite is a few hundred deliberate choices you can judge one by one, not a sculpted surface. The
> preview sheet gate (AC-1) exists so a miss costs a sheet, not an integration.

The pixel look (spec 0025) draws the scene into a low resolution image (about 360 pixels tall), with
a figure mask in the scene image's alpha (3D figures 1, everything else 0), outlines from that mask,
tone mapping, the ink grade, and a 32 colour palette with dither. Units are 3D models whose
animation the battle view drives through clip names (`look.clips`: idle, run, three attacks, cast,
hit, heavy hit, guard, two deaths, three dodges, victory). Attacks are scheduled so a clip's contact
frame (`contactFraction`) lands on the tick the core resolves the blow; those cues are built once per
battle from the 3D clip durations. After every mixer update the view calls `model.pose()`.

Pixel art only survives whole number scaling. Spec 0025's zoom moves the orthographic camera's view
box through 5 distances, so the world to pixel ratio changes with zoom and any sprite would be
resampled unevenly. Tone mapping and the ink grade also shift every colour, so a sprite's drawn
colours would not survive the pipeline as drawn. The battle view also squashes, leans and turns unit
groups, which would stretch a flat card.

## Requirements

**User stories**:
- As the player, I want Marshal, Archmage and Genin to be genuine pixel art in the pixel look, so I
  can judge whether hand-made pixel characters are the direction for the whole roster.
- As the player, I want them to animate and react like every other unit (blows landing on time,
  hits, deaths, dodges), and to switch back to their 3D models in the ink look with `P`.

**Acceptance criteria**:
- **AC-1**: `npm run sprites` writes a preview sheet per pilot unit (`docs/sprites/<id>.png`, every
  animation's frames in rows, scaled 4x with a 1 pixel grid gap). The sprites are not used in battle
  until you approve the sheets (the pilot list stays empty in code until then).
- **AC-2**: Each pilot sprite is built from pixel parts drawn only in the sprite ramps (`SPRITE_RAMPS`,
  about 48 colours: 3 to 4 tones per material) plus transparent, follows the style guide below, has
  its own one pixel near black outline inside a one pixel transparent border, stands about 44 pixels
  tall (a standard human), and is drawn in one 3/4 view facing right.
- **AC-2b**: Cloth drawn in the team ramp shows blue tones on your units and red tones on enemies
  (the same drawing, recoloured); armour, skin, hair and weapons keep their drawn colours.
- **AC-3**: Each pilot unit has idle, run, attack, cast, hit, guard, death, dodge and victory
  animations of 6 to 10 frames each (hit 6), played at 16 frames a second; idle and run loop. Every
  clip role the battle view plays maps to one of them (attack2, attack3 to attack; heavy hit to hit;
  forward death to death; right and back dodges to dodge).
- **AC-4**: In the pixel look, a pilot unit shows its sprite and hides its 3D model; in the ink look
  it shows its 3D model and hides its sprite. `P` switches mid battle with no glitch in timing.
- **AC-5**: A pilot unit's attack shows its contact frame on the tick the blow lands (the same tick
  its 3D clip's contact frame would), for every attack in a battle.
- **AC-6**: Sprites always face the camera, upright, and are drawn 1 to 1: every sprite pixel is
  exactly one scene pixel at every zoom level and camera turn (checked by a frame readback). They
  flip to face their target, left or right on screen, and keep their facing while a unit faces
  nearly straight toward or away from the camera (no flicker). They lunge, get knocked back, hop,
  rise when casting and drop in at spawn exactly as the 3D model would.
- **AC-7**: Sprite pixels show their drawn ramp colours exactly when untinted (no tone mapping,
  grade, outline, dither or palette snap applied to them); the light where a unit stands tints them a
  little (between 0.85 and 1.15 per channel, the same factor on every pixel of the unit). Bloom never
  changes a sprite pixel.
- **AC-8**: Hit glows, status glows (burning, buffs) and the death dissolve play on sprites (the
  dissolve in whole sprite pixels); stealth draws a sprite with every other pixel left out (a
  checker); a small dark blob shadow sits under each sprite and fades as it dissolves. Sprites cast no
  sun shadow.
- **AC-9**: Sprites are hidden correctly behind and in front of walls, props, 3D units, other sprites
  and spell effects (effects nearer the camera draw over a sprite).
- **AC-10**: In the pixel look, zoom changes the pixel size: one world unit across the camera plane is
  always 40 scene pixels, and zoom levels are the whole number scales from one below to three above the view's
  default scale (at 1080p: 2x to 6x; never below 1x). One wheel notch is one level. The default level
  is the scale whose view best matches the ink look's framing (battle and board views alike). A resize
  picks the default again and clamps the current level. This replaces spec 0025's zoom steps (its
  AC-6 zoom clause) and their code.
- **AC-11**: Every other unit is unchanged in both looks; the library and portraits keep the 3D
  models; `npm run check` passes; `src/core` is untouched and battle results don't change.

## Options considered

### Option 1: Sprites read the 3D model's animation (one driver, two views)

The 3D model stays the unit's model and keeps playing its clips, hidden in the pixel look. A sprite
card in the unit's group reads which clip is playing and how far in, and shows the matching sprite
frame, aligned so its contact frame lands at the clip's contact time.

**Pros**:
- Battle timing, cues and every reaction work unchanged, in both looks, with `P` mid fight.
- No new animation driver; the look switch is a visibility switch.

**Cons**:
- The hidden 3D model still animates (a small CPU cost per pilot unit).
- One-shot sprite animations hold their first or last frame when the 3D clip runs longer.

### Option 2: Sprites as their own UnitModel with their own clips

A sprite unit model with empty animation clips of the sprite's own length, built instead of the 3D
model in the pixel look.

**Pros**:
- Sprite timing is native; no hidden 3D model.

**Cons**:
- Cues are built once per battle from clip lengths, so switching look mid battle breaks timing, or
  needs the unit rebuilt and every cue recomputed.
- The battle view's unit record holds its model as fixed; swapping it touches a lot of code.

### Option 3: Sprites as full drawn frames

Every frame a complete pixel grid, no parts.

**Pros**:
- Most expressive per frame.

**Cons**:
- About 70 complete grids per unit; you chose parts instead.

## Decision

**Chosen option**: Option 1: sprites read the 3D model's animation, built from posed pixel parts.

Pilot units get a sprite card beside their 3D model; the pixel look shows the card and hides the
model, the ink look does the reverse, and the card picks its frame from the model's playing clip.

## Rationale

Your choices fix most of the shape: pixel parts, one flipped 3/4 view, 16 frames a second, baked
shading with a light tint, zoom by pixel size, sprites only in the pixel look. The remaining
structural call is who drives the animation. The battle's attack cues are computed once from clip
lengths, and you want `P` to compare looks mid fight; Option 2 breaks one of those or rewrites the
unit record. Option 1 keeps every timing rule in one place and turns the look switch into a
visibility flip. The cost (a hidden skinned model animating) is small for three units and is
revisited if the roster moves over.

Sprite colours must come out as drawn, so they skip tone mapping and the grade. They are drawn into
the same scene image (so depth against walls, 3D units and spell effects stays natural) but mark
themselves in the mask with alpha 0.5, and the passes that would change colour leave those pixels
alone. The runner up, compositing sprites after the grade from a separate image, would hide spell
effects in front of a sprite (sparks on the struck unit), so it was rejected.

## Feature design

**Style guide** (taken from a commercial pixel archer you showed as reference; its style is described
here in words, and none of its pixels are copied, traced or added to the repo, since its licence
forbids redistribution):
- Stocky and readable: about 44 pixels tall, about 3 heads tall, a big head or helmet, broad
  shoulders, short legs, feet planted wide; the weapon held out in front, toward the right.
- A one pixel near black outline around the whole silhouette; inside the figure, forms are separated
  by the darker tones of each material, not by black lines.
- 3 to 4 tones per material (highlight, base, shade, deep shade), lit from the top left; metal gets
  a bright specular pixel or two; no gradients or dither inside a sprite.
- Motion carried by a few clear poses: idle breathes by a one pixel shift of head and chest; hit
  includes a white impact flash frame; death falls into a flat heap.
- Each unit's own identity (silhouette, weapon, headgear, faction colours on trims) stays from its
  data; the team ramp marks the side.

**Data model** (art data in `src/art/sprites/`, one file per unit, `src/art/sprites/<id>.ts`, plus
`index.ts` with `SPRITE_PILOT` and the defs map):
- `SpritePart`: `id: string`, `rows: string[]` (one character per pixel; `.` is transparent, every
  other character is a key into the def's `keys`), required. All rows the same length.
- `SPRITE_RAMPS` (`src/art/sprites/ramps.ts`): named ramps of 3 to 4 sRGB hex tones, light to dark:
  `outline` (1 tone), `steel`, `gold`, `leather`, `wood`, `skin` (two skin ramps), `hair` (dark,
  brown, grey), `cloth` (neutral linen), `team` (a placeholder ramp, recoloured per team), `trim`
  ramps in the three pilot factions' colours, `magic` (spell glow), `white` (flash). About 48 colours.
- `TEAM_RAMPS`: the `team` ramp's tones for `player` (blues around `TEAM_COLOR.player`) and `enemy`
  (reds around `TEAM_COLOR.enemy`).
- `SpriteDef`: `unit: UnitId`, `keys: Record<string, { ramp: string; tone: number }>` (character to a
  ramp tone),
  `parts: SpritePart[]`, `anims: Record<SpriteRole, SpriteAnim>`, `size: { w; h }` (frame canvas,
  pixels), `anchor: { x; y }` (the feet point in the frame canvas).
- `SpriteAnim`: `frames: SpriteFrame[]` (6 to 10), `loop: boolean`, `contact?: number` (frame index
  where a blow lands or a spell leaves; required for attack and cast).
- `SpriteFrame`: `parts: { part: string; x: number; y: number; flip?: boolean }[]` (drawn in list
  order, later on top), `hold?: number` (frames at 16 fps this frame lasts, default 1; lets idle
  breathe slowly at the same frame rate).
- `SpriteRole`: `'idle' | 'run' | 'attack' | 'cast' | 'hit' | 'guard' | 'death' | 'dodge' | 'victory'`.
- Invariants (tested): every part reference exists; every key names an existing ramp and tone; every
  frame's composed pixels fit inside `size`; `contact` is inside the frame range; frame counts 6 to 10.

**Composer** (`src/art/sprites/compose.ts`, pure, no three.js): `composeFrame(def, role, i)` returns
an RGBA grid (`Uint8Array`, `size.w * size.h * 4`) built from the parts and ramps, plus a team
index grid (which pixels use the `team` ramp and which tone); `composeFrame(def, role, i, team)` swaps
in `TEAM_RAMPS[team]`. Used by the atlas builder in the game and by the preview tool (which draws
both teams).

**Preview tool** (`src/tools/sprites.ts`, `npm run sprites`): writes `docs/sprites/<id>.png` for every
def (pilot or not), each role a row, 4x, with node's zlib and a small PNG encoder (no new dependency).

**Sprite card** (`src/render3d/spriteFigure.ts`): one per pilot unit, a child of the unit's group.
- Texture: an atlas of all composed frames for one team (`DataTexture`, nearest filtering, no
  mipmaps), built once per def and team and shared by every instance of that side.
- Material: unlit; samples the frame texel; discards transparent texels; colour = sRGB ramp colour
  converted to linear, times the light tint, plus hit glow (`shading.hitAmt`, `hitColor`); dissolve
  by `shading.dissolve` against a noise taken per sprite texel; opacity follows stealth; writes
  depth; writes alpha exactly 0.5 (blending off) so the pipeline knows a sprite pixel.
- Placement, once per frame in `placeOrtho` right after the camera snap (not a per object render
  hook): anchor = the group's world position plus the model root's world offset from the group
  (translation only, vertical included, so lunges, knockback, hops, the caster rise and the spawn
  drop carry over; rotation and scale are ignored, so squash, lean and turns never stretch the card).
  The card faces the camera plane, is sized `size.w * PIXEL.worldPerPixel` by
  `size.h * PIXEL.worldPerPixel`, and is moved within the camera plane so the anchor lands on a whole
  scene pixel. `frustumCulled = false`.
- Visibility: one helper decides both: `modelShown` = the intro and death rule (today's
  `ts >= 0 || !alive` expression) and the look is ink; `cardShown` = the same rule and the look is
  pixel. Everything that read `model.root.visible` for the unit's presence (auras, death holds) reads
  the rule instead.
- Stealth: when the unit is stealthed the card discards every other pixel (a checker in sprite
  texels), keeping blending off and the 0.5 mask.
- Glows: hit glow is flat (`hitColor × hitAmt`, no direction); status glows add the model's current
  emissive colour × intensity (read from its first material each frame).
- Blob shadow: an ellipse 0.7 by 0.35 cells on the floor under the anchor, colour palette entry 0,
  opacity 0.45 × (1 − dissolve), floor mask 0. Sprites never cast shadow map shadows.

**Pipeline changes to spec 0025** (`BattleView3D.ts`, `pixel.ts`):
- The tone mapping pass becomes a `PixelToneShader` in place of `OutputPass` in the pixel composer.
  It reads the mask from `sceneTarget` (the composer's own buffers lose it): for mask 0.5 it takes
  the colour from `sceneTarget` (before bloom, so bloom never touches sprites) and only encodes it to
  sRGB; for every other pixel it applies ACES plus sRGB to the bloomed buffer as before.
- The grade, outline and palette passes read the mask (`tMask`): the grade, dither and palette snap
  skip sprite pixels (they are already exact); the outline pass treats only alpha above 0.99 as a 3D figure (sprites carry their own
  outline, and 3D figures still outline against sprites).
- Zoom by pixel size (AC-10): `PIXEL.worldPerPixel = 1 / 40`. The view's scale `k` is the zoom
  level; the low resolution size is `w = ceil(bufferW / k)` by `h = ceil(bufferH / k)`; the
  orthographic view box is exactly `w * worldPerPixel` wide and `h * worldPerPixel` tall, centred, so
  scene pixels are square. The camera snap moves in `worldPerPixel` steps; when `w` or `h` is odd the
  snap target is offset by half a pixel on that axis so pixel edges, not centres, fall on the grid.
  Default level: the `k` whose view box height is nearest `2 * orthoHalfHeight(home distance, fov)`
  (the ink framing at the home orbit: `DEFAULT_ORBIT` in battle, the fitted orbit on the board).
  Levels: default minus 1 to default plus 3, at least 1. The wheel adds up delta and moves one level
  per 100. The orbit distance no longer zooms in the pixel look (the camera keeps it only for near
  and far).

**Value sourcing**:
| Action | Value produced / displayed | Source |
|---|---|---|
| Pick animation | sprite role | among the model mixer's enabled actions (disabled counts as weight 0): a one-shot (any role but idle and run) beats the base loop; among equals, the highest effective weight, then the most recently started; its clip name looked up in the unit's `look.clips` (reverse map; twin clones share the name), aliases per AC-3; unknown or none → idle |
| Loop frame | frame index | `(action.time / clip.duration) × the loop's total length in 16ths`, so the sprite loop wraps with the clip, walked through the holds |
| One-shot frame | frame index | clip time drives it (a sped up attack plays faster): `start = contactFraction(clip) × clipDuration − contact / 16` (`contact` 0 when unset; `start` may be negative); index from `(action.time − start) × 16` through the holds, held at the first frame before `start` (this also covers a clip started at an offset) and at the last frame after the end; cut when the clip ends |
| Flip | facing left or right | the unit group's world yaw as a direction, dotted with the camera's right axis: below −0.15 faces left, above 0.15 faces right, between keeps the previous facing |
| Tint | per channel factor 0.85 to 1.15 | per unit per frame: `L = A + Σ colour_i × intensity_i / (1 + (d_i / distance_i)²)` over the scene's torch `PointLight`s (`A` = the hemisphere light's sky colour × intensity), divided per channel by the mean of `L` over the 64 board cell centres (computed once when the arena is built), clamped to 0.85..1.15; the sun and rim lights are left out (their shading is drawn into the pixels) |
| Status glow | added colour | the model's first material `emissive × emissiveIntensity`, read each frame |
| Card size | world size | `SpriteDef.size` × `PIXEL.worldPerPixel` |
| Card snap | world offset | the anchor projected to low resolution pixels, rounded, moved back into the camera plane |
| Hit glow, dissolve | colour, discard | the unit's `UnitShading` (same values the 3D model uses) |
| HP bar height | overlay position | `model.height` (unchanged; the sprite is drawn to the same standard height) |
| Zoom | scale `k`, view box | `PIXEL.worldPerPixel`, the drawing buffer size, the home orbit framing (formula above) |
| Pilot | which units get sprites | `SPRITE_PILOT` in `src/art/sprites/index.ts` (empty until the sheets are approved) |

**Key invariants**:
- The 3D model keeps driving animation for pilot units in both looks; the sprite never changes
  battle timing or state.
- A sprite pixel's colour reaches the screen exactly as drawn except for its unit's tint and glows.
- Every sprite pixel is one scene pixel.
- Frame canvases keep a one pixel transparent border, so the hand outline is never clipped.

**Security model**: not applicable (local rendering).

**Configuration required**: none.

**Critical test scenarios**:
- Defs (unit tests): part references, ramp keys, sizes, contact ranges and frame counts hold for
  every def; team pixels recolour per team and nothing else changes; `composeFrame` puts a known part pixel at the right place, and flip mirrors it. Verifies
  **AC-2**, **AC-3**.
- Frame picking (unit tests, pure helper): loop wrap with holds; one-shot alignment puts the contact
  frame at `contactFraction × duration` for several clip lengths; holds first and last frames;
  aliases map. Verifies **AC-3**, **AC-5**.
- Zoom (unit tests): levels and default `k` for 1080, 1440 and 900 tall buffers. Verifies **AC-10**.
- Browser: a pixel look battle with a pilot unit: read back a frame and confirm the sprite's pixels
  are unscaled ramp colours in a whole pixel grid at two zoom levels and two camera turns; `P`
  mid fight swaps sprite and model. Verifies **AC-4**, **AC-6**, **AC-7**.
- Browser: a pilot unit hit, killed and stealthed; a spell effect in front of a sprite. Verifies
  **AC-8**, **AC-9**.
- `npm run check`. Verifies **AC-11**.

## Build plan

No build approach is recorded for this project; the plan uses thin end to end slices (assumed),
with your approval gate before any sprite reaches battle.

1. Add the sprite data types, `composeFrame`, the def invariant tests and the preview tool with its
   PNG writer. Satisfies **AC-1**, **AC-2**, **AC-2b**.
2. Draw the Marshal: parts and all nine animations; write the sheet. Satisfies **AC-2**, **AC-3**.
3. Draw the Archmage and the Genin; write the sheets; show you all three and wait for your approval
   (redraw on feedback). Satisfies **AC-1**, **AC-2**, **AC-3**.
4. Change the pixel look's zoom to pixel size levels (tests first). Satisfies **AC-10**.
5. Add the mask aware tone, grade, outline and palette passes. Satisfies **AC-7**.
6. Add the sprite card (atlas, material, placement, flip, blob shadow) and the frame picking helper
   with its tests; switch model and card with the look. Satisfies **AC-4**, **AC-5**, **AC-6**,
   **AC-8**, **AC-9**.
7. Turn on `SPRITE_PILOT` for the approved units; check in the browser (readbacks, `P` mid fight,
   hits, deaths, stealth, effects); run `npm run check`; log in `docs/PLAN.md`. Satisfies **AC-4**
   to **AC-9**, **AC-11**.

## Consequences

**Positive**:
- Real, reviewable pixel art; every pixel is a line in a file.
- Parts can be shared and recoloured, which makes the whole roster feasible later.
- Battle timing and reactions need no changes.

**Negative / tradeoffs**:
- The art quality rests on code-authored pixels; the preview gate may take several rounds.
- In the pixel look, three sprite units stand among about 150 pixelated 3D units until the roster
  moves over, so the board is a mix of styles.
- One view only: when the camera is turned far around, sprites still show their 3/4 front.
- Hidden 3D models still animate for pilot units.
- Sprites have only a blob shadow, no sun shadow, so they look flatter than the 3D units beside them.
- Spec 0025's zoom steps are replaced: zoom is coarser (5 whole scales) and depends on window size.
- Spell effects drawn over a sprite pixel skip tone mapping there (their colour can clip).

**Neutral**:
- Sprite art lives in `src/art/sprites/`, beside the other look data, not in `src/content`.
- `docs/sprites/` holds the preview sheets, committed so you can review them in the repo.

## Follow-up

- [x] After the pilot verdict: move the roster (a spec on shared parts, recolours by faction, and
  riders and robots).
- [x] Decide whether the pixel look becomes the only look (then portraits and the library move too).
- [ ] Back views (units seen from behind) if the one view reads wrong from turned cameras.
- [ ] Update spec 0025's AC-6 zoom clause to point here (done with this spec).
