# Review, raz-modex/distinct-characters (spec 0018 performance), 2026-11-29

**Reviewed by**: Claude Sonnet 5.5 (author on a different model)
**Scope**: 8 files, commit d3bf3c0 vs fed24a1
**Verdict**: Approve with nits

## Summary
Merges the static arena into one mesh per material and shadow role, drops the GTAO pass, splits skinned and rigid dressed materials, caches each figure's finished head, hat and garb groups and clones them, and draws library stills only for on-screen cards. I found no blockers or majors. The `once` cache, the dresser split and the `onScreen = false` start all hold up when traced. The leftovers are stale AO comments and docs, and a few silent-failure paths in `mergeArena`.

## Minor
### 🟡 Stale ambient occlusion references, `src/render3d/BattleView3D.ts:401`
**Problem**: Comments at BattleView3D.ts:401 and :1014-1015, `fx3d.ts:585` and `README.md:207` still describe an AO pass, and the README still lists "ambient occlusion" as a rendering feature. Spec 0017's text may also still mention it.
**Why it matters**: The comments justify the fx pass ordering by a pass that no longer exists, which misleads the next reader. The README now overstates the look.
**Suggested fix**: Reword the comments (the fx scene is drawn straight after the scene so it is depth-tested), and drop AO from the README feature list.

### 🟡 Quality step 1 now saves almost nothing, `src/render3d/BattleView3D.ts:1056`
**Problem**: Step 1 used to remove GTAO, the big cost. It now disables the bloom pass, which is cheap, so a slow machine spends 3 s (the sample window) at a near-identical cost before step 0 drops the resolution.
**Why it matters**: The auto-quality ladder is nearly a no-op at its middle rung. It also silently changes the look (no glow) for little gain.
**Suggested fix**: Drop the middle rung (go straight to the lower resolution) or make step 1 something that actually costs (e.g. cap pixel ratio at 1.5). Not blocking.

### 🟡 `mergeArena` silently drops or alters meshes, `src/render3d/arena.ts:196`
**Problem**: (a) Meshes with a material array are skipped with no trace, so they vanish from the scene. (b) `mergeGeometries` returns null on any attribute, morph, `normalized` or array type mismatch, and the code just `continue`s, which drops a whole material's worth of arena. Morph attributes are not stripped like the other extras. (c) `visible = false` meshes are not checked, so a hidden mesh in a GLB becomes visible once merged. (d) Negative scale is not handled: `applyMatrix4` does not flip winding, and a mirrored piece would render inside out (current `place` calls use positive scales only).
**Why it matters**: Today's KayKit dungeon pieces probably trigger none of these, but a model swap (spec 0019 is about replacing art) fails with missing geometry and no error.
**Suggested fix**: Skip non-visible meshes, delete `morphAttributes`, and throw or `console.warn` on the array-material and null-merge paths so a bad asset is loud. Optionally flip the index winding when the determinant is negative.

### 🟡 Test covers the happy path of `mergeArena` only, `tests/arenaMerge.test.ts:8`
**Problem**: Nothing tests a non-indexed geometry, a missing uv or normal, or the skipped-array path (the code written for them). The `once` cache and the stage's `onScreen` gating have no test either.
**Why it matters**: These branches are the likeliest to break when the arena art changes.
**Suggested fix**: Add a non-indexed and a no-uv case to the existing test, and one assertion that two figures built from the same `Figure` share geometry but not group instances.

## Nits
- ⚪ `src/render3d/figure.ts:197`, `mergePieces` now has a leftover bare `{ ... }` block that kept the old indentation; remove the braces and dedent.
- ⚪ `src/render3d/models.ts:361`, two stacked doc comments on `Dress` (the old one-liner and the new block); delete the old one.
- ⚪ `src/render3d/figure.ts:575`, `makeHat` repeats the face front `rz * 0.93` from `makeHead`; share a constant so the two cannot drift.
- ⚪ `src/render3d/unitStage.ts:71`, an off-screen still never draws if its canvas has zero size (hidden by `display: none`); that is likely fine, but worth knowing for a still read by a screenshot test.

## Strengths
- The `once` cache is sound. `Group.clone` shares geometry and material and deep-copies `userData` (so `noInk` survives). Each clone gets its own `Figure_Hat` node, so the bone wobble is per unit. `dressMeshes` assigns materials on the clone's meshes only, and the dresser clones materials rather than mutating the shared finish, so the pristine original is never touched. The cache is keyed by `Figure` in a `WeakMap`, and a figure is tied to one body, so the garb frame never differs between users.
- The dresser split is correct. The `materials` list for disposal holds both variants, and hit-glow and dissolve uniforms are shared through `shading`, so both stay in sync. `removeUnit` disposes only clones.
- `inkArena` runs after the merge on the merged material clones, and the `WeakSet` guard still applies, so the world ink is applied once per merged material. Shadow roles are preserved (floors receive only).
- `onScreen = false` is safe: `IntersectionObserver` always fires an initial callback for each observed target, so animated and still figures start on the first report. A cached still is blitted immediately regardless.
- GTAO removal left no dead code: no `GTAOPass` import, `aoPass` field or reference remains in `src` or `tests`. The specs, PLAN and numbers are honest and include before and after.
- Lint and the touched tests (`arenaMerge`, `figures`, `ink`) pass.

## Test coverage
`tests/arenaMerge.test.ts` checks grouping by material and shadow role, tint baking, position baking and `vertexColors`. The `once` cache, dresser split and stage gating are covered only indirectly (`figures.test.ts` and the existing ink tests), and the perf claims rest on the manual profile in PLAN.md (AC-1 and AC-2 were not re-run by me).
