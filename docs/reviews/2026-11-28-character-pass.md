# Review, raz-modex/main (HEAD~1..HEAD), 2026-11-28

**Reviewed by**: Sonnet 5.5 (fresh review pass; author model not stated)
**Scope**: 10 files, commit range HEAD~1..HEAD
**Verdict**: Approve with nits

## Summary

A presentation-only character pass: a pure hit/death/dodge planner, a procedural spine/chest/head/cape/hat spring layer applied after the mixer, shader injection for directional hit glow, dissolve and a baked crease attribute, and view wiring. `tsc` is clean and all 208 vitest tests pass. `src/core` is untouched, the planner is deterministic (hash of uid and tick), and the new render code allocates nothing per frame. I found no blockers or majors, only a handful of minors around replay state, clip-name coupling and untested view wiring.

## Minor

### 🟡 Caster-school memory survives `play()` and uses a longer window than the spec, `src/render3d/BattleView3D.ts:437`, `:1844`

**Problem**: `castSchool` is never cleared in `play()` (units, fx and sfx are). `fxSec` keeps counting across battles, and uids can repeat, so a replay started within 3 s could colour an ability hit with the previous battle's school. The spec says 2 s, the code uses 3 s.
**Why it matters**: A wrong glow colour on replay, and a spec/code mismatch.
**Suggested fix**: Clear the map in `play()` (next to `this.fx.clear()`) and align the window with the spec, or update the spec.

### 🟡 Reaction clip names are hard-coded while `look.clips.hit/death/dodge` are now dead for the battle view, `src/render3d/BattleView3D.ts:217`, `src/art/look3d.ts:75-181`

**Problem**: The view now plays `Hit_A/Hit_B/Block_Hit/Death_A/Death_B/Dodge_*` straight from the planner. `look.clips.hit/death/dodge` are ignored by `BattleView3D` (`UnitViewer` still reads `clips.death`). `oneShot` silently returns if a clip is missing.
**Why it matters**: A model with a different clip set would silently lose its reactions, and the unit viewer and battle now disagree about the death clip. Content-is-data is weakened.
**Suggested fix**: Either drop the fields from `look3d` or have the planner's clip names be mapped through `look.clips`. At minimum note the coupling in `look3d.ts`.

### 🟡 Mixer "original state" can capture a layered bone pose, `src/render3d/bodyRig.ts:158`, `src/render3d/BattleView3D.ts:1109`

**Problem**: `restore()` runs right before `mixer.update`, but events (which call `oneShot`/`setBase`, hence `action.play()`) are applied earlier in the frame, while spine/chest/head still carry last frame's layer. Three's `PropertyMixer.saveOriginalState` runs when a track binding first activates (for example first use of a track after `stopAllAction` on revive) and would store the layered quaternion. It is used when total weight on a binding is below 1 and when the last action on it deactivates.
**Why it matters**: Probably invisible (tiny angles, rare weight < 1 moments), but it is a state leak the "restore before mixer" design is meant to rule out. I did not reproduce it, so treat it as a risk, not a confirmed bug.
**Suggested fix**: Call `rig.restore()` for the unit before events are applied or inside `oneShot`/`setBase` before `play()`, or confirm in a test with a clip that animates `chest` and a revive.

### 🟡 Damage-over-time ticks get the white pop, hold and hit flash, `src/render3d/BattleView3D.ts:1340-1345`, `:2519`

**Problem**: Every poison/burn tick now sets `hitAt`, so `shadeUnit`'s `pop` branch paints the first 45 ms white at peak strength, then the element colour. It also adds `impactUntil` (slows the mixer to 0.1x for 25 ms) and an extra rig kick. The spec table says dot hits show the element colour.
**Why it matters**: A flickering white flash every tick on a poisoned or burning unit could read as noisy and drowns the element colour the spec asks for. Minor, subjective.
**Suggested fix**: Skip the white pop (and probably the hold) when the tier is `graze` from a dot cause.

### 🟡 No automated coverage for the view wiring or shader strings, `src/render3d/models.ts:393-470`, `src/render3d/BattleView3D.ts`

**Problem**: Planner, rig and cavity bake are well tested, but the `onBeforeCompile` string replacements (a missed `replace` silently does nothing) and the damage/death/revive state machine have no test. Visual harness evidence is referenced in docs only.
**Why it matters**: A three upgrade that renames a chunk would silently remove the hit glow or dissolve with a green test suite.
**Suggested fix**: A small test that runs the replacement over three's real `ShaderLib` chunks and asserts each marker was found, plus a dissolve/revive round trip if the view can be built headless.

## Nits

- ⚪ `src/render3d/models.ts:579-593`, the outline dissolve test uses `* 1.08 + 0.05`, so at the initial `dissolve = 0.02` a few ink pixels vanish before the body does. Harmless; start the dissolve at 0 or drop the +0.05 offset.
- ⚪ `src/render3d/bodyRig.ts:4-9`, the header and spec mention a `hips` lookup; only spine/chest/head are used. Fine, just keep the spec in line.
- ⚪ `src/render3d/BattleView3D.ts:1829`, after `skipToEnd` the rig is updated with the last frame's `fxDt`; harmless but a `0` there would be cleaner.
- ⚪ `docs/specs/0001-character-detail-reactions.md`, planner signature in the spec (`planDeath(blow)`, `dodgeClip(angle)`, `reactionColor`) differs from the code (`planDeath(bearing, cause)`, `dodgeClip(bearing, uid, tick)`, `schoolGlow`).

## Strengths

- Quaternion math checks out: `P⁻¹·R·P·q` with `P` the product of the animated ancestors' local quaternions (root excluded) gives a model-frame rotation, and chest/head see the already-layered parents, which is the right order. Drapes are recomputed from `rest` each frame so nothing accumulates.
- Restore/capture ordering is sound including paused (`mixer.update(0)`), double `update` without restore (`skipToEnd`) and an unanimated bone; substeps keep the springs stable at the 0.1 s frame cap even at 4x speed.
- Direction conventions (bearing, pitch/roll/twist signs, lean and roll from `knockDir`) are consistent end to end; all verified by hand against the Three.js axis conventions.
- Revive resets dissolve, shadow casting and `death`; removed or hidden focus targets fall back to a neutral look; the shading uniforms are shared objects so a hit or death is a few writes, with no recompile; `bakeCavity` is idempotent per shared geometry and bails safely without normals.
- Planner is pure, deterministic and thoroughly unit tested; `src/core` is untouched.

## Test coverage

Configured (vitest). Covered: `planHit`/`planDeath`/`dodgeClip` tiers, directions and determinism (`tests/reaction.test.ts`), rig conversion, restore and drapes (`tests/bodyRig.test.ts`), and the crease bake (`tests/cavity.test.ts`). Untested: the GLSL injection, the `BattleView3D` damage/death/revive wiring and replay reset (see the minor above).

## Resolution (2026-11-28, same day)

All findings addressed in the follow-up commit:

- Caster school memory: cleared in `play()`; window set to the spec's 2 s.
- Clip coupling: the planner returns keys of `Clips` (`hit`, `hitHeavy`, `guard`, `death`, `deathForward`, `dodge`, `dodgeRight`, `dodgeBack`, added to `look3d`), and the view plays `look.clips[key]`. `tests/clips.test.ts` checks every clip every unit names exists on its body.
- Mixer original state: the layer comes off (`rig.restore()`) before events apply each frame, before `skipToEnd` applies events, and at the start of `setBase` / `oneShot`; `restore()` is a no-op when the layer is not on.
- Damage ticks: no white pop and no impact hold (`hold: 0` for `dot`); they glow in their element's colour from the first frame.
- Coverage: shader edits moved into `patchCharacterShader` / `patchOutlineShader`, which record missing chunk markers; `tests/shaderPatch.test.ts` runs them on the installed three's `ShaderLib`. The dissolve timing moved into the pure `dissolveProgress` (tested). The remaining view wiring is covered by the runtime ledger in `/check verify`.
- Nits: the outline's lead over the body ramps in with the dissolve, which now runs from 0; `skipToEnd` places units with no spring time; the spec's module notes match the code.
