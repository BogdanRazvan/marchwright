# Review, raz-modex/distinct-characters (ink rendering, 375b42f), 2026-11-29

**Reviewed by**: Sonnet 5.5 (author on a different model)
**Scope**: 8 files, commit 375b42f vs f1a5467
**Verdict**: Changes requested

## Summary
Spec 0017 adds an ink shading model (banded light plus object or world space hatching) to the character shader and the arena, brushy outlines, a darker light rig and a grade pass that replaces colour correction and vignette. The GLSL is sound (no reserved words, derivatives sit in uniform control flow, uniforms and varyings are declared once, the cache keys are bumped), `src/core` is untouched and the new tests pass. The headline issue is that the same ink shader runs in a different colour space in the turntable and portrait stages than in battle, so the bands do not mean the same thing there. A few smaller readability and robustness points follow.

## Major
### 🟠 Ink bands are calibrated for linear light but run after tone mapping in the unit viewers, `src/render3d/models.ts:720`
**Problem**: `mwInk` is injected at `#include <dithering_fragment>`, which comes after `tonemapping_fragment` and `colorspace_fragment`. In `BattleView3D` the scene renders into the composer's half float target, where three applies neither ACES nor the sRGB encode, so `gl_FragColor` is linear and the ratio `lum(lit)/lum(diffuseColor)` is meaningful. `UnitViewer` (`UnitViewer.ts:60`) and `unitStage` (`unitStage.ts:143`) render straight to the canvas with `toneMapping = ACESFilmic` and sRGB output. There `gl_FragColor` is already tone mapped and sRGB encoded while `diffuseColor` is still linear, so the ratio is inflated (an sRGB encoded 0.1 is about 0.35) and the shadow and mid thresholds (`INK.dark`, `INK.mid`) land in the wrong places.
**Why it matters**: AC-1 requires the library turntable and portraits to shade in the same bands as battle. They will band differently (fewer ink shadows, different hatch coverage), and the light rig was retuned there by eye (`environmentIntensity` 0.14) to compensate, which hides the mismatch rather than fixing it.
**Suggested fix**: Make the ink run before `tonemapping_fragment` (after `opaque_fragment`), where the value is linear in every path, then keep the rim, hit glow and edge additions where they are (or move them too, so they get tone mapped consistently). Alternatively pass a uniform that linearises `gl_FragColor` for the direct to screen path. Verify with the three library shots against battle.

## Minor
### 🟡 The grade desaturates and darkens FX and hit glows, `src/render3d/ink.ts:152-163`
**Problem**: The grade runs on the whole frame, FX included (the FX pass is drawn into the same target). Only red dominant colours keep 95% saturation (`warm`); blue, green, cyan and violet spell colours drop to half saturation, then the S curve and the oval vignette apply. At the left and right edge of a 16:9 frame the vignette factor is about 0.4, at the corners about 0.2.
**Why it matters**: AC-4 and AC-5 require spell effects and hit glows to stay readable, and school colours (frost, arcane, poison) are the cue for them. In `docs/art/ink/after-battle.jpg` the Fortify ring and Arcane Bolt are legible, but they sit in the bright centre; nothing shows an effect near the edge columns or a non red school glow.
**Suggested fix**: Exempt bright, saturated pixels from the desaturation (key on saturation times luminance, not only red dominance), or draw the FX after the grade. Take one shot with a blue or green spell on an outer column before ratifying.

### 🟡 Shared per material uniform with a shared program is correct, but the `Glow` switch is fragile, `src/render3d/models.ts:765`
**Problem**: `mwInkOn` is a per material uniform value while the program key (`mw-rim5`) is shared. This works: three calls `onBeforeCompile` once per material (programs are cached per material, uniforms live on the material), so each material gets its own value. It depends on `mat.name === 'Glow'` being set before first compile. It is, in `figure.ts:117`.
**Why it matters**: A material renamed later or cloned by `dresser` would silently flip ink on for an eye or gem.
**Suggested fix**: Read the name once in `dresser` and pass a flag into `addRimLight`, or add a test that every `Glow` material compiles with `mwInkOn = 0`.

### 🟡 Vertex shader reads a varying it just wrote, `src/render3d/models.ts:851`
**Problem**: `vMwObj` is assigned and then read in `mwNoise(vMwObj * 3.5)` in the same vertex shader. Reading a vertex output after writing it is legal in desktop GLSL and accepted by ANGLE, but GLSL ES 3.00 formally treats vertex outputs as write only, and some mobile drivers reject or return undefined.
**Why it matters**: It passes on the author's Radeon via ANGLE; a failure elsewhere is a black or missing outline hull, hard to diagnose.
**Suggested fix**: Compute `vec3 mwO = position * mwObjScale;`, assign `vMwObj = mwO;` and noise from `mwO`. The noise is sampled from bind pose `position`, so split vertices at hard edges get the same width and no cracks open, which is right.

### 🟡 Arena ink guard lives in `userData`, which `Material.clone` copies, `src/render3d/ink.ts:100`
**Problem**: `userData.mwInk` is the "already inked" flag, but `Material.copy` JSON clones `userData` and does not copy `onBeforeCompile` or `customProgramCacheKey`. `arena.ts:75` clones the cached GLTF material for tinted pieces on every `buildArena`. Today no piece type is both tinted and untinted, so the cached source material is never flagged and the bug does not show. If one ever is, every later battle view gets clones flagged as inked with no patch, and the floor or walls lose their ink without any error.
**Why it matters**: A latent trap; the first battle looks right and later ones do not.
**Suggested fix**: Track inked materials in a module level `WeakSet<Material>` instead of `userData`.

### 🟡 `uRes` initial value ignores pixel ratio until the first refit, `src/render3d/BattleView3D.ts:1030`
**Problem**: `gradeRes.set(width, height)` uses CSS pixels. Sync afterwards is correct: `fitResolution` sets it to `width * pr, height * pr`, `resize()` forces a refit (`lastPr = 0`), the quality drop path resets `lastPr`, and `ShaderPass` clones the uniform so the mutated Vector2 is the live one. Only the frames before the ResizeObserver first fires use the wrong grain scale.
**Why it matters**: One or two frames of mismatched grain on first show; the grain is fixed, so no lasting effect.
**Suggested fix**: Initialise with `renderer.getPixelRatio()` times the size.

## Nits
- ⚪ `src/render3d/ink.ts:60-61`, `INK.mid = 1.6` and `lightLevel` may rarely be reached: in three 0.187 punctual lights are not scaled by pi, so the 2.2 key gives a lit over albedo ratio near 0.7 plus fill. The light band is then mostly torch and specular only. Worth confirming that is intended, since the PLAN entry calls it three flat bands.
- ⚪ `src/render3d/ink.ts:67-71`, `swap` replaces the first match only and records misses in a module level array that nothing but the test reads; the character patch uses `shaderMisses` instead. Two mechanisms for the same job.
- ⚪ `src/render3d/BattleView3D.ts:45`, the `./ink` import sits between three/addons imports; group it with the local imports.
- ⚪ `docs/specs/0017-ink-rendering.md:4`, status is still "Proposed" though the work is built and measured.

## Strengths
- Program cache handling is right: the arena patch chains the previous `onBeforeCompile`, appends a distinct key suffix (so inked and plain programs never share), and the character and outline keys were bumped (`mw-rim5`, `mw-outline3`).
- Hatching is anchored to object or world space, antialiased with `fwidth` and faded below a few pixels; the derivative calls are inside a uniform condition, so no undefined derivatives.
- Ink is applied before the rim, hit glow and dissolve edge, so feedback stays bright and AC-5 effects are untouched; `Glow` pieces are excluded.
- Tests assert the real three shader sources are patched, check ordering and guard against the `flat` reserved word. The PLAN entry records before and after fps (about 7%, inside the AC-6 budget) with shots in `docs/art/ink/`.
- `src/core` is untouched and all tunables live in `INK`.

## Test coverage
`tests/ink.test.ts` covers the shader text edits (character and arena patches, ordering, a reserved word guard, band ordering). GLSL compile and runtime behaviour cannot be unit tested here, so the library and battle shots plus `/check verify` carry the visual claims. Not covered: the outline vertex patch (`patchOutlineShader` brush noise), the grade shader, and the `Glow` exclusion; a text level test for the outline patch would be cheap.
