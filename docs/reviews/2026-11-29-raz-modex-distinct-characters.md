# Review, raz-modex/distinct-characters, 2026-11-29

**Reviewed by**: Claude Sonnet 5.5 (author on Claude Opus 5.5)
**Scope**: 173 files (commit 0aaabe1 vs 929546b; 152 character files, art, render3d, tests, spec, PLAN)
**Verdict**: Changes requested

## Summary
Adds a code-built figure kit (bone build, borrowed parts, built heads, rigid garb, hunch layer, grim grade) and a figure for all 152 characters, with a uniqueness test. The architecture is sound and the hunch layer, merge cache and part rebinding hold up under scrutiny. Two defects need fixing: the recolour now routes the KayKit steel swatches through the new skin rule (breaking gilding and tinting armour), and figures with long legs stand below the ground. `npm run check` is green (521 tests pass), but nothing covers the render code that holds both bugs.

## Major
### 🟠 Steel swatches are caught by the new skin rule, `src/render3d/models.ts:158`
**Problem**: `recolor` now tests `skin` (hue 12..45, sat < 0.62, light > 0.45) before anything else, and the old `gild` check that ran first has moved into `cloth()`. The KayKit atlases' main steel swatches, (151,143,134) and (168,162,157) (hue about 30, sat 0.06 to 0.08, light 0.56 to 0.64), satisfy the skin test. They are among the largest areas of the Knight, Barbarian and Mage atlases (14k and 10k px on the Knight). I confirmed the colours and the hue arithmetic by reading the GLB atlases.
**Why it matters**: (1) `gild: true` no longer turns steel to gold for any figure, and 81 characters use `gild`. (2) For figures with a built head, `skinTo` is set, so warm-grey armour is repainted in the figure's skin tone (scaled by `l / SKIN_L`). The surface map is derived from the original atlas, so the result would be fleshy but still metallic. (3) For `head: 'own'` skeletons the skin branch returns null, so their steel stays ungilded and ungraded. The author's after-lineups may not exercise a gilded or Knight-steel case. I could not render it here, so please confirm visually with a gilded Knight.
**Suggested fix**: Narrow the skin test to the actual skin swatches (saturation floor around 0.22, or match the known skin colours) and keep the gild check ahead of it, as before. Then check a gilded figure and a plain Knight in the viewer.

### 🟠 Long-legged figures stand below the ground, `src/render3d/figure.ts:315` (applyBuild), `src/render3d/models.ts:504`
**Problem**: `applyBuild` lengthens the legs by scaling the upperleg and lowerleg bones, but nothing raises the hips or the model, and every clip rewrites `hips.position` to the original 0.4057. I ran the build on the Knight with `legs: 1.8`, `torso 1.2`, `head 0.55`. The skinned lowest point was y = -0.248 at rest and -0.287 after 0.3 s of idle. The unmodified model sits at about 0. Normalisation measures the height only (`max.y - min.y`) and never the foot offset, and `BattleView3D` places `model.root` at y = 0.
**Why it matters**: A 1.8 leg figure sinks by about 12% of its height, so feet and shins disappear under the board. The effect grows with `legs` (the range allows 2.4), and it also lowers the figure's silhouette against the health bar and the shadow. The `height` the model reports (`BASE_HEIGHT * scale`) no longer matches where the head is. Idle, run and attack clips all hold the hips at the original height, so a per-clip fix is not enough.
**Suggested fix**: Offset the model root up by the foot depth, measured after the build (`-box.min.y * s`), and carry it into every placement. Alternatively, shift the hips rest position and add the same offset to the hips position tracks when clips are registered. Add a test that builds a figure and asserts its lowest point is near 0 in idle (the check I ran loads the GLB under Node).

## Minor
### 🟡 Knee bends shear under the non-uniform thigh scale, `src/render3d/figure.ts:334`
**Problem**: `upperleg` is scaled `(1/hips, legs/hips, 1/hips)`. The knee rotates the shin about x, so for a thigh scale with y ≠ z the shin's thickness axis picks up the y stretch (up to 1.8x or more) as it swings. The `lowerleg` compensation only fixes length. The spine has the same property (waist x/z against torso y), although it bends little. The comment says scales are uniform wherever a joint bends a lot, which is not true for the knee.
**Why it matters**: Calves visibly thicken and lengthen in run and kick poses. This is subtle in a still lineup and easy to miss in review.
**Suggested fix**: Check a run frame at legs 2.0 or more. If it shows, apply the length stretch through uniform scale plus a translation offset on the child instead of a non-uniform thigh scale.

### 🟡 The mixer's saved original pose includes the hunch, `src/render3d/figure.ts:1302`
**Problem**: The pose layer is sound for the normal frame loop. `before`/`last` restores the clip pose when the mixer skips a write (three only writes a bone when its value changed), and `BodyRig.restore` hands back clip plus hunch, which the `equals(last)` check recognises. One gap remains: PropertyMixer saves its `_origin` when a clip first binds a bone, and mid-battle that is clip plus hunch, because `rig.restore()` returns clip plus hunch, not the bare clip. Any frame that blends at total weight below 1 (a fresh action fading in, or the mixer restoring an original state) then mixes the hunch in a second time before `pose()` adds it again.
**Why it matters**: A brief extra lean for hunched figures (up to 0.45 rad at the spine) on some clip changes. It is not cumulative.
**Suggested fix**: Capture the bare clip pose for the binding, or take the hunch off the bones before calling `setBase`/`playOnce`. A small test with the real mixer and two crossfaded clips would show whether it is visible.

### 🟡 Mage hats and rigid hats no longer spring, `src/art/figure.ts` and `tests/figures.test.ts:31`
**Problem**: AC-6 says hat springs still work. `BodyRig` drives only `*_Hat` nodes on the head bone, and the test forbids all KayKit headgear (including `Mage_Hat`) on a built head. Built headwear is merged static geometry, so no figure with a built head has a springy hat.
**Why it matters**: A requirement is quietly dropped, although a spring is only visible on the 12 Mage-body units.
**Suggested fix**: Either note the change in the spec (AC-6 and Consequences) or hang a flop-able headwear piece (widebrim, pointed) as a drape target.

### 🟡 Mounted riders: height and legs, `src/render3d/models.ts:504`
**Problem**: The rider scale comes from the standing height with long legs, but the rider sits with its legs folded, and the seat clips are cached per body (not per figure). The legs of a 1.8x figure will hang lower than the KayKit-length stub the seat clip assumes.
**Why it matters**: Riders look smaller than foot soldiers, and long shins may clip into the horse. Spec 0016 says height normalisation is measured after the build, and this case is not examined.
**Suggested fix**: Look at every mounted unit in the viewer. If it reads badly, measure a mounted rider's scale from torso and head only.

### 🟡 No test for the render side, `tests/figures.test.ts`
**Problem**: The new tests cover vocabulary, ranges and uniqueness, but not `buildFigure`, `applyBuild`, `figurePose` or the recolour, which is where both Major findings live. The look test that the commit replaced also guarded gear.
**Why it matters**: Test signal is configured. A Node-only test that loads a GLB with `GLTFLoader.parse` (as my check did), builds a figure and asserts the foot height and the bone scales is cheap. A recolour test on the atlas swatches (steel stays steel under `gild`; skin takes the tone) would catch finding 1.
**Suggested fix**: Add those two tests.

## Nits
- ⚪ `tests/figures.test.ts:60`, the AC-3 test asserts `head <= 0.8` and `legs >= 1`, looser than AC-3 (0.7, 1.3). `BUILD_RANGES` makes it redundant, but the assertions read as the spec's check.
- ⚪ `docs/specs/0016-distinct-figures.md`, Feature design says head 0.5 to 0.8 and legs 1 to 1.5, while `BUILD_RANGES` and the Assumed list say 0.42 to 0.7 and 1.3 to 2.4.
- ⚪ `src/render3d/figure.ts:1310`, `figurePose` builds a `chain` array per joint per unit per frame. Compute the chain once at creation, as `BodyRig` does.
- ⚪ `src/render3d/figure.ts:104`, `mat()` and `finishes` cache module-level materials for the life of the page. That is fine (the dresser clones per unit and the repo already leaves materials undisposed), just worth a comment.
- ⚪ Draw cost: each garb piece and the head become 1 to 4 merged meshes, each with an ink hull and a shadow draw, so a figure may issue roughly 3x the draw calls it did. No evidence of a problem, but worth a check on a full 12v12 board.

## Strengths
- The merge cache is safe. Each figure literal belongs to exactly one character (none are shared), the `WeakMap` is keyed by the Figure object, labels are `index:piece@bone` or `head`, and the frame used for the garb depends only on the figure. Cached geometry is never disposed elsewhere (BattleView only disposes marks and fx), and shared unit primitives have their `mwCavity` stripped on clone.
- `rebind` is correct. All five human bodies have identical rest transforms (I compared them), so borrowed meshes keep their own bone inverses and bind matrix against the target's bones, and the clips then drive them.
- Bone compensation in `applyBuild` nets out correctly: head, arms, hands and `handslot` end at the intended scale, so held weapons keep their size. `nodeName` handles three.js dropping dots from bone names.
- The hunch is built from P⁻¹·R·P and recovers when the mixer does not write the bone, so it does not accumulate, and it plays correctly with `BodyRig.restore/update` ordering.
- The uniqueness tests (figure signature, then face per faction) give a real guard on AC-2, and `src/core` is untouched.

## Test coverage
`npm run check` passes (typecheck, lint, 34 files, 521 tests). New logic that is covered: figure data (vocabulary, ranges, hex colours, unique signatures and faces, no KayKit headgear on a built head). Not covered: `buildFigure`, `applyBuild`, `rebind`, `mergePieces`, `figurePose`, the new `recolor` skin and grim branches, and the normalisation in `createUnitModel`. The two Major findings live in that untested code.
