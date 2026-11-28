# 0001. Character detail, animation feel and hit reactions

**Date**: 2026-11-28
**Status**: In Progress

## Summary

The battle characters get more painted detail, livelier motion and much better reactions to being hit,
using only the KayKit models already in the repo. A small pure module decides how each blow should
land (how hard, which way, what colour), and a cheap bone layer on top of the existing animation clips
plays it. Nothing in the rules changes, and the frame rate must stay where it is.

All decisions here were taken in an unattended (`--auto`) run. Each one is marked **Assumed** and
waits for you to ratify it.

## Context

Characters are CC0 KayKit GLB models (one shared rig: `hips`, `spine`, `chest`, `head`, arms, legs)
loaded and recoloured in `src/render3d/models.ts`, styled with a rim light, procedural noise and an ink
outline. `src/render3d/BattleView3D.ts` plays them back from the precomputed battle event stream.

Hit reactions today are one flinch for every blow: `Hit_A` if the unit is idle, a 0.22 s knockback that
always leans the body backwards in its own frame (even when the blow comes from the side), and a whole
body white then red flash. Deaths always play `Death_A` and then sink through the floor. The dodge is
always `Dodge_Left`. Every idle loop starts on the same frame, so a line of units breathes in lockstep.
The models already contain `Hit_B`, `Death_B`, `Block_Hit` and `Dodge_Backward/Forward/Right`, all unused.
Measured from the clip data: `Death_A` falls backward (0.8 s), `Death_B` crumples forward (2.6 s),
`Hit_A` is a light push back, `Hit_B` a heavier one with a dip.

Performance baseline, measured on 2026-11-28 with a scripted harness (seed 424242, first floor 1
battle, Chromium, CPU throttled 4x, auto quality pinned at full, uncapped frame rate, median of 3 runs):
**31.7 fps, 26.6 ms main thread work per frame** (p95 frame 48.2 ms). Run to run noise is about 10%.

## Requirements

**User stories**:

- As a player, I want each character to look crafted and alive up close, so the warband feels worth caring about.
- As a player, I want every blow and spell to visibly land on its target, from the right side, as hard as it hit, so I can read the fight at a glance.

**Acceptance criteria**:

- **AC-1**: Idle loops start at different phases and run at slightly different speeds per unit, so no two units breathe in lockstep. Deterministic per unit id.
- **AC-2**: Living units turn their head (and a little of the chest) toward their current target, smoothly and clamped, so they look aware. Off while dead.
- **AC-3**: Character meshes carry baked crease and edge shading (concave folds darker, convex edges a touch lighter, metal edges shinier), computed once per geometry at load. No extra draw calls.
- **AC-4**: Melee strikes add a chest coil during the wind up and an unwind through the blow, synced to the existing `Drive` phases. Contact still lands on the core's hit tick.
- **AC-5**: Each damage event is sorted into a reaction tier by a pure planner: `graze` (small or damage over time: bone flinch only, no clip, so flurries never restart clips), `hit` (`Hit_A`), `heavy` (`Hit_B`, longer knockback, a short shake of the struck body, stronger flash), `guard` (all damage absorbed by a shield: `Block_Hit` and a shield coloured flash). Unit tested.
- **AC-6**: Flinch, lean and knockback push away from the source in the unit's own frame: a blow from the side tips the body sideways, a blow from behind pitches it forward.
- **AC-7**: The struck side of the body glows in the blow's colour (attacker's faction impact colour for attacks, the spell's school colour for abilities, the element colour for damage over time) after a brief white pop. Replaces the whole body red fade.
- **AC-8**: Lasting statuses show on the body while they last: stun sways the upper body in a daze, frost and chill shiver and slow the idle, burn flickers a charred glow. They stop when the status ends.
- **AC-9**: Deaths pick a clip from the killing blow: from the front, `Death_A` (thrown back); from behind, or with no blow (damage over time, overtime), `Death_B` (crumples forward, sped up to land in time). The killing blow hits harder (bigger knock, hit stop). The body then dissolves with a glowing edge in its faction colour instead of sinking through the floor; the ink outline dissolves with it.
- **AC-10**: A dodge plays `Dodge_Left`, `Dodge_Right` or `Dodge_Backward` depending on where the attacker stands.
- **AC-11**: `src/core` is untouched and the same input gives the same `BattleResult`. Every visual choice is deterministic per unit and tick (no `Math.random` in the planners).
- **AC-12**: No frame rate loss: with the same harness, full quality median work per frame and fps stay within run to run noise of the baseline above (work no more than 5% higher). The automatic quality step down still works.
- **AC-13**: The library and lineup figures (`UnitViewer`, `unitStage`) still render correctly with the new shading.

## Options considered

### Option 1: Procedural bone layer plus a pure reaction planner (chosen)

Keep the KayKit clips as the base. After each mixer update, add small rotations to `spine`, `chest` and
`head` from damped springs (flinch), a smoothed look target and phase curves (strike coil, daze, shiver).
A pure module in `src/art` turns each blow into a reaction plan. Shading gains a few uniforms
(directional hit glow, dissolve) and one baked vertex attribute (crease and edge).

**Pros**: crisp and directional for any blow; tiny CPU cost (a few quaternion multiplies per unit);
the planner is unit testable; no new assets or dependencies.
**Cons**: additive rotations can fight a clip if too strong, so they must stay small and fade during attacks.

### Option 2: Clips only (more clip variety, smarter selection)

Use the unused clips and pick between them, with no procedural layer.

**Pros**: simplest.
**Cons**: clips are not directional (every hit pushes straight back), restarting clips on every flurry
hit looks jittery, and it does nothing for detail or awareness.

### Option 3: Physics ragdoll for deaths and big hits

**Pros**: the most natural falls.
**Cons**: needs a physics dependency, costs real CPU per body, and is hard to keep readable and on beat.

## Decision

**Chosen option**: Option 1: procedural bone layer plus a pure reaction planner. **Assumed** (auto run).

## Rationale

The request asks for crisp, believable, directional reactions without slowing the game. Clips alone
cannot point a reaction at its source, and a ragdoll breaks the "no slower, no new dependencies" bar.
A thin additive layer gives direction, weight and variety for almost no cost, and keeps the existing
timing system (`Drive`, cues) in charge of when things happen.

## Feature design

**Modules**:

- `src/art/reaction.ts` (new, pure, no Three.js): `planHit(blow) → HitPlan`,
  `planDeath(bearing, cause) → DeathPlan`, `dissolveProgress(sinceDeath, plan)`,
  `dodgeClip(bearing, uid, tick) → clip key`, `dotSchool(statuses)` and `schoolGlow(school)` for colours.
  Bearings are the source's direction in the target's own frame (radians, 0 = in front). Clips are
  returned as keys of the unit's `Clips` (`hit`, `hitHeavy`, `guard`, `death`, `deathForward`, `dodge`,
  `dodgeRight`, `dodgeBack`, set in `src/art/look3d.ts`), and the view plays `look.clips[key]`.
- `src/render3d/bodyRig.ts` (new): finds the `spine`, `chest` and `head` bones (plus rigid capes on the
  chest and soft hats on the head) once per unit, saves each frame's clip pose before adding the layer
  and puts it back before the mixer update and before any clip starts (so nothing accumulates and the
  mixer never records a layered pose), and runs the springs and curves.
- `src/render3d/models.ts`: crease and edge bake (cached per geometry), shader inputs `mwHit*` (colour,
  strength, view space direction) and `mwDissolve` / `mwEdgeColor`, shared by a unit's body and outline
  materials. The shader edits live in `patchCharacterShader` / `patchOutlineShader`, which record any
  chunk marker they fail to find (tested against the installed three.js sources).
- `src/render3d/BattleView3D.ts`: wiring in `damage`, `dodge`, `unitDied`, `unitRevived`,
  `statusApplied/Ended`, `abilityCast` (remembers each caster's school for its damage, cleared on
  `play()`), `placeUnit` / `animateBody` / `shadeUnit`.

**HitPlan** (from `planHit`): `tier`, `clip` (`null` for graze), `knock` (world units), `flinch`
(spring impulse, radians), `shake` (amplitude), `hold` (seconds of impact freeze on the target),
`flash` (strength and seconds).

**Value sourcing**:

| Action       | Value                 | Source                                                                                     |
| ------------ | --------------------- | ------------------------------------------------------------------------------------------ |
| hit reaction | share of max HP       | `damage.amount / unit.maxHp` (event + spawn)                                               |
| hit reaction | attacker weight       | `look.feel.weight` of `damage.source` (or 1 when none)                                     |
| hit reaction | direction             | source position minus target position, rotated by the target's yaw                         |
| hit colour   | attack                | `feel.impact` of the attacker                                                              |
| hit colour   | ability               | school of the source's latest `abilityCast` within 2 s (`spellLook`), else attacker impact |
| hit colour   | dot                   | element of the cause: burn fire, poison green, bleed red, frost blue                       |
| guard tier   | shield took it all    | `amount === 0 && absorbed > 0`                                                             |
| death clip   | killer bearing, cause | `unitDied.killer` position; last `damage.cause` on that unit                               |
| idle phase   | per unit              | hash of `uid`                                                                              |

**Key invariants**: reactions never move a unit's board position (the knock is a visual offset that
returns to zero); a reaction never cuts a scheduled attack or cast (`Drive`); graze never starts a clip.

**Critical test scenarios**:

- Planner tiers and directions for front, side and back blows, light and heavy, shield absorbed, kill, verifies **AC-5**, **AC-6**, **AC-9**, **AC-10**.
- Planner is deterministic for the same input, verifies **AC-11**.
- Existing battle determinism and purity tests stay green, verifies **AC-11**.
- Harness run before and after, verifies **AC-12**.

## Build plan

Tracer bullet (no approach on record, so the default end to end slices):

1. [x] Pure planner `src/art/reaction.ts` and `tests/reaction.test.ts`, satisfies **AC-5**, **AC-6**, **AC-9**, **AC-10**, **AC-11**
2. [x] Bone layer `src/render3d/bodyRig.ts` and the damage wiring: tiers, directional flinch, knock, shake, guard, satisfies **AC-5**, **AC-6**
3. [x] Shader: directional hit glow and dissolve uniforms (body and outline), crease bake, satisfies **AC-3**, **AC-7**, **AC-9**, **AC-13**
4. [x] Deaths and dodges from the planner, satisfies **AC-9**, **AC-10**
5. [x] Status reactions (daze, shiver, char), satisfies **AC-8**
6. [x] Idle desync, head tracking, strike coil, satisfies **AC-1**, **AC-2**, **AC-4**
7. [x] Harness run, screenshots, results table in `docs/GRAPHICS.md`, satisfies **AC-12**

## Consequences

- Hit feedback becomes part of the art data (`src/art/reaction.ts`), so tuning it is a data change with tests.
- The shader program key changes once (`mw-rim3` to a new key); the first battle compiles it as before.
- The bone layer assumes the shared KayKit bone names; a future model without them simply gets no layer.

## Follow-up

- Assumed decisions to ratify: Option 1 itself; the tier thresholds (graze under 5% of max HP, heavy at 16% or a heavy attacker); death clip by bearing; dissolve replacing the floor sink.
- Spell missiles per school (a real fireball mesh) remain on the `docs/GRAPHICS.md` later list.

## Rationale pointer

Reasoning lives above in Options considered and Rationale (single file spec).
