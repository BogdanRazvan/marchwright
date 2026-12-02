# 0047. The forge machine rig

**Date**: 2026-12-02
**Status**: Accepted

## Summary

The forge (spec 0024) can only build people today: its skeleton is a fixed set of 18 human bones. This
spec adds a separate machine pipeline beside it, so the Templar siege line (spec 0045) can be sculpted
as real machines: rigid wooden and iron parts on hinges, strings and slings that bend, a top that turns
slowly toward its target, ammo that sits loaded and then flies, and keyed motions for firing, being hit
and breaking apart. It reuses the forge's shapes and mesher (the code that turns clay into triangles);
everything else (rig, bake, motions, scene builder) is machine only, so the human pilot is untouched.

## Context

Spec 0045 makes the Templar unique line a machine: Ballista, Catapult, Trebuchet. You chose to sculpt
them in the forge, and to show the forged model in battle (pixelated like every other 3D unit), so its
motion is seen where it matters.

The forge cannot do that yet. `src/forge/rig.ts` lays out one human skeleton (`BONES`, `PARENT`,
`rigFor(build)`), `src/forge/bake.ts` blends skin weights by distance (so a hinge would smear and an arm
would drag the frame), `src/forge/motion.ts` keys human stances only, and `src/render3d/forge.ts`
builds clips for those 18 bones. The shapes (`sdf.ts`) and the mesher (`mesher.ts`) carry no human
assumptions.

The battle already has a facing and a turn cost: `Battle.turnToward` (`src/core/battle/simulate.ts`)
turns a unit toward its target at `stats.turnSpeed` degrees per second and keeps it busy until the turn
ends, emitting `unitTurned`. Spec 0045 opted machines out of it ("no facing"); you want the opposite: a
big, slow turn. Shot timing comes from `contactFraction(clip)` (`src/render3d/clipTiming.ts`), a table
measured on the KayKit clips; forged people fall back to its estimate.

Machines fire rarely (about one shot every 3s) from the back line; two to six may share a board.

## Requirements

**User stories**:
- As a player, I want the siege machines to look and move like real machines (a bow that draws, an
  arm that swings, a stone that flies), so the Templar unique reads at a glance.
- As a player, I want a machine to visibly and slowly turn toward its next target, so I can see what
  it will shoot and why it is slow to react.

**Acceptance criteria**:
- **AC-1**: A character declares a machine with `looks.machine: MachineId` (`'ballista' | 'catapult' |
  'trebuchet'`). Such a unit is drawn by the machine pipeline in battle, the library, portraits and the
  unit viewer, whatever the forge toggle (`sculptOn`) says (machines have no other body). It has no
  `looks.figure` and is not in `SCULPT_PILOT`.
- **AC-2**: Each machine is a builder in `src/forge/machines/<id>.ts` returning its rig (named bones,
  each with a parent and a pivot), its clay parts and its motions. One bone is the root (`base`); every
  other bone has a declared parent; no cycles.
- **AC-3**: Rigid parts are not skinned. Each bone's parts are meshed on their own (never smoothly
  joined with another bone's parts, since the mesher's smooth union would weld the stone to the cup) into
  a plain mesh on that bone's node, in a node tree that mirrors the rig. Neighbouring bones' meshes meet
  with a hard seam (they may overlap). Only bending parts (bow string halves, trebuchet sling) are skinned
  meshes, blending between exactly two bones along a declared segment, weight running linearly from 1 on
  the first bone at the segment start to 1 on the second at its end.
- **AC-4**: Bones per machine (the builder may add fixed detail bones, never drop these):
  - Ballista: `base`, `turret` (post, stock, bow), `limb_l`, `limb_r`, `nock` (slides back along the
    stock), `ammo` (the bolt, child of `nock`), `banner`. The string is two bending halves, `limb_l` to
    `nock` and `limb_r` to `nock`.
  - Catapult: `base`, `turret` (frame), `arm` (hinged at the axle), `ammo` (the stone in the cup, child
    of `arm`), `banner`.
  - Trebuchet: `base`, `turret` (frame), `arm` (hinged at the axle), `weight` (counterweight, hinged at
    the arm's short end), `pouch`, `ammo` (child of `pouch`), `banner`. The sling bends from the arm's
    long end to `pouch`.
- **AC-5**: Turning: the model's root stays at the unit's starting direction (player 180°, enemy 0°) for
  the whole battle. The battle view still sweeps `u.yaw` as it does for people, but for a machine
  (`UnitModel.rigid`) it calls `model.aim(u.yaw)` instead of setting `root.rotation.y`
  (`BattleView3D.ts` near line 1863); `aim` turns only `turret` by `yaw − baseYaw`. For rigid models the
  view skips every other root effect: bank and lean into turns, the cast bob, squash and stretch, and the
  death turn away from the killer (`planDeath` turn is null). The slowness itself is the battle rule in
  spec 0045 (AC-4b there): machines use the existing `turnSpeed` stat at a low value.
- **AC-6**: Motions, one per clip job in `Clips`:
  - `attack`, `attack2`, `attack3`: the same firing motion in three small variants (pace and recoil differ
    slightly). Ballista: limbs flex back as `nock` pulls back, release snaps them forward. Catapult: `arm`
    winds down, then swings up to the crossbar. Trebuchet: `weight` drops, `arm` swings over, the sling
    whips `pouch` around.
  - `cast` (the ability): a bigger, slower version of the firing motion.
  - `hit`: a short jolt of `turret`; `hitHeavy`: a bigger rock that also tilts the frame.
  - `death`, `deathForward`: break apart. The firing part snaps and falls (its bone drops and turns), the
    limbs or weight drop, `banner` topples, the frame tilts and sinks. The two differ in which way it
    falls (back from a blow from the front, forward otherwise).
  - `idle`, `run`, `guard`, `dodge`, `dodgeRight`, `dodgeBack`, `victory`: hold the rest pose (still).
- **AC-7**: Release: every `attack*` and `cast` motion marks its release moment (`release`, seconds). The
  machine's contact fraction is `release / length` and its cocked fraction `0.7 × release / length`, read
  through one helper `contactOf(look, clip)` / `cockedOf(look, clip)` at every place the view reads
  `contactFraction` or `cockedFraction` today (`BattleView3D.ts` near 2077, 2104, 2126, 2128). For a
  machine's attack, the projectile leaves at the clip's release, not at `rangedWindupSec`: the view's
  `releaseTicks` for a machine is the time from the cue's clip start to `release`, and the cue starts the
  clip that far ahead of the attack event so the clip plays at its own speed (never sped up or cut).
  `ammo` is hidden at `release` and shown again before the motion ends (the reload), with a stepped
  (discrete) scale track on the `ammo` node, so it never shrinks gradually. `cast` contact is its
  `release` likewise.
- **AC-7b**: Clip length: `clipDuration` (`models.ts:86`) has a machine branch, checked first, returning
  `machineClipDuration(id, clips, clip)`, so the view's cues never drop a machine's clip as length 0.
- **AC-8**: Ammo as projectile: the `ammo` parts are baked a second time on their own, giving one shared
  geometry per machine (bolt or stone). `fx3d.ts` gains a shot kind `'machine'` that carries the machine id
  (pooled by id, oriented along its flight; the bolt flies flat, a stone arcs, its spin and trail set in
  `fx3d`). A machine's `look.projectile` is `'machine'`, so the view never treats it as melee (no slash
  effect, extra swing or weapon trail). This covers the basic attack; the ability shots, the boulder arc's
  height and the bolt beam are spec 0045's (AC-8b there).
- **AC-9**: Size: each machine fits inside one board cell. Its footprint is the largest horizontal radius
  from the `turret` axis over the rest pose and every motion except death (arm and banner swing count),
  and that radius is at most half the machine's cell fraction (growing with the star: ballista smallest,
  trebuchet fills the cell and is tallest). So it fits at any turn. The scene builder scales by this
  footprint, not by height. `UnitModel.height` is the real scaled height (bars, aura, stun stars, chest
  aim read it); `look.scale` is set from the footprint so rings and discs fit the machine.
- **AC-9b**: Portraits and the unit viewer fit a machine by the larger of its width and height, not height
  alone (`unitStage.ts`, `UnitViewer.ts`), with the same three quarter turn people get.
- **AC-10**: Look: wood is matte, iron fittings go to the forge's metal material, the `banner` carries the
  Templar mark (white with a red cross). Materials go through the same dressing as forged people (ink
  patch with `noInk`, outline, hit glow, dissolve), so a machine flashes, outlines and dissolves like any
  unit.
- **AC-11**: Budget: at most 60k triangles per machine (outline shells not counted) and about 1s to bake,
  once per machine type, cached in its own map keyed by `MachineId` (with the ammo geometry) and shared by
  every instance. Strings and the sling are drawn at least 2 art pixels thick at the default pixel size,
  so the pixel pass never drops them.
- **AC-12**: Tests: one rule `isMachine(look)` in `src/art/look3d.ts` (true when `looks.machine` is set)
  is the only exemption, never a list of ids. Every suite that walks all units filters on it where a human
  body is expected: `tests/figures.test.ts` (including "every unit has a figure"), the forge test,
  `humans.test`, `looks.test` (no two look alike) and `clips.test`; each still fails on a human repeat.
  In `tests/factionLooks.test.ts`, test 2 skips machines by the same rule, and a new test checks each
  machine's banner paint uses the colours of a `MACHINE_MARK` constant in `src/art/factionLooks.ts`
  (Templars: white and red), the same constant the builder reads. `FACTION_LOOKS.templars` is unchanged.
- **AC-13**: Machine looks carry no `figure`; `body`, `props` and `height` take neutral values and `clips`
  uses fixed machine clip names (one per job), so code that reads them keeps working.

## Options considered

### Option 1: One general rig for people and machines
Turn `rig.ts` into data (a bone list with parents and pivots); the human skeleton becomes one instance,
each machine another, sharing bake, motions and the scene builder. **Pros**: one pipeline, no duplicated
clip code. **Cons**: rewrites the human pilot's rig, bake and motion types (every pose keyed by `Bone`),
with real risk to Marshal and Genin for a feature that does not need it.

### Option 2: A separate machine pipeline sharing shapes and mesher (chosen)
Machines get their own rig, bake (a plain mesh per bone, skinned strings), motions and scene builder in
`src/forge/machines/` and `src/render3d/machines.ts`; they reuse `sdf.ts` and `mesher.ts`.
**Pros**: the human forge is untouched; rigid weights are simple and exact; each machine's bones are its
own names; rigid parts as plain meshes on a node tree cannot smear at a hinge. **Cons**: a second,
smaller copy of the bake loop (colours, occlusion) and of clip building; more draw calls per unit (about
8 to 12).

### Option 3: One fixed machine bone set
A single list for all machines (base, turret, arm, string, weight, sling, ammo). **Pros**: one motion
vocabulary. **Cons**: each machine carries bones it never uses, and the next machine needs the list
changed again.

## Decision

**Chosen option**: Option 2: a separate machine pipeline that shares the forge's shapes and mesher.

Machines are rigid parts on named hinges with bending strings, a slow turning top, loaded ammo that
becomes the projectile, and keyed motions with a release moment.

**Implementation skills**: `character-builder` (`.agents/skills/character-builder/`)

## Rationale

The forge's human code is keyed by human bone names all the way down (poses, stances, weights from
distance). Making it general would touch every pose for a gain only machines need, while the pilot
units are still awaiting your verdict. A separate pipeline keeps that risk at zero, and the shared
part is exactly the part with no human assumptions: the clay and the mesher. The duplicated bake loop
is small (colour and occlusion over a mesh) and machines want different weights anyway.

Plain rigid meshes per bone with a few skinned bending segments match what machines are: wood does not
bend, rope does. Meshing each bone on its own is forced by the mesher, whose smooth union would weld
neighbouring parts into one surface.
Driving the turn from the existing `turnSpeed` and `unitTurned` means no new battle rule beyond a low
stat, and the view already knows how to sweep a turn. Today the view fires every ranged shot at the
battle's fixed windup and speeds the clip up to match; taking the release from the motion itself, and
starting the clip early enough, keeps the long trebuchet swing at its own pace.

## Feature design

**Data model sketch** (pure data and maths, no storage):
- `MachineId = 'ballista' | 'catapult' | 'trebuchet'`, on the character's looks type beside `figure`:
  `machine?: MachineId`. `Look3D` gains `machine: MachineId | null`.
- `MachineBone { name: string; parent: string | null; pivot: V3 }` (pivot in model metres, resting
  unturned, axes as the forge: +y up, +z forward toward the enemy).
- `MachineRig { bones: readonly MachineBone[]; footprint: number }` (`footprint`: the cell fraction the
  widest extent is scaled to, per AC-9; starting values 0.6, 0.75, 0.9).
- `MachinePart extends Clay { color; metal?; paint?; grid: 'frame' | 'fittings' | 'banner';
  follow: { bone } | { bend: [from, to]; a: V3; b: V3 } }`.
- `MachineModel { rig; parts: MachinePart[] }`. Meshing groups by (bone, grid), plus one group per bend
  part; never across bones. Grids: `frame` 12 mm, `fittings` 6 mm (ammo too), `banner` 8 mm (tuned against
  the triangle budget).
- `MachinePose { turn?: Record<bone, V3>; move?: Record<bone, V3>; hide?: readonly bone[] }` (hide becomes
  a discrete scale track on that bone's node).
- `MachineMotion { keys: { t; pose }[]; loop: boolean; release?: number }`.
- `Machine { rig; model: MachineModel; motions: Record<Job, MachineMotion> }` (`Job` imported as a type
  from `src/forge/motion.ts`), built by `machine(id)` in `src/forge/machines/index.ts`.
- `UnitModel` gains `rigid?: boolean` and `aim?(yaw: number): void`; `ShotKind` gains `'machine'` with a
  machine id on the shot.

**State transitions**: ammo per shot: loaded → released (hidden, projectile flies) → reloaded (shown).

**Interface surface** (functions, not endpoints):
| Function | Inputs | Output | Errors |
|---|---|---|---|
| `machine(id)` (`src/forge/machines/index.ts`) | `MachineId` | `Machine` | throws on unknown id |
| `bakeMachine(model)` (`src/forge/machines/bake.ts`) | `MachineModel` | per bone baked meshes, plus skinned bend meshes | none |
| `bakeAmmo(model)` | `MachineModel` | `Baked` of the `ammo` parts alone, at the origin | throws if no ammo part |
| `buildMachine(id, look)` (`src/render3d/machines.ts`) | id, look | `UnitModel` with `rigid`, `aim`, clips, height | none |
| `machineClipDuration(id, clips, clip)` | id, clip names, clip | seconds | 0 for an unknown clip |
| `machineRelease(id, clip)` | id, clip name | release fraction 0 to 1 | 0.4 if the clip has none |
| `contactOf(look, clip)`, `cockedOf(look, clip)` | look, clip | fraction | machine: from `release`; else the `clipTiming` table |
| `isMachine(look)` (`src/art/look3d.ts`) | look | boolean | none |
| `ammoGeometry(id)` | id | shared `BufferGeometry` for the projectile | none |
| `UnitModel.aim?(yaw)` | battle yaw | turns `turret` relative to the base | absent on people |

**Value sourcing**:
| Action | Value | Source |
|---|---|---|
| Draw a unit | which pipeline | `look.machine` set → machine pipeline (checked before `sculpt` and `human`) |
| Turn | how far and how fast | `unitTurned { from, facing, untilTick }` from the battle; turn rate is `stats.turnSpeed` (spec 0045 sets it) |
| Turn | the base's direction | the unit's facing at battle start (player 180, enemy 0), fixed |
| Fire | when the projectile leaves | `machineRelease(id, clip)` × clip length; the cue starts the clip that far ahead (replaces `rangedWindupSec` for machines) |
| Fire | the projectile's mesh | `ammoGeometry(id)`, via shot kind `'machine'` |
| Fire | flat or arcing flight | the machine id: ballista flat, catapult and trebuchet arc (`fx3d`) |
| Fire | which attack variant | the existing `pickAttack` |
| Death | which way it falls | the existing choice between `death` and `deathForward` |
| Size | scale | `rig.footprint` × cell size ÷ (2 × largest radius from the turret axis over all non death motions) |
| Size | bars, stars, chest aim | `UnitModel.height` = scaled real height |
| Size | rings, disc | `look.scale` from the footprint |
| Portrait | framing | the larger of scaled width and height |
| Banner | colours | `MACHINE_MARK.templars` in `src/art/factionLooks.ts` |

**Key invariants**:
- `base` has no turn or move key in any motion except the death sink and tilt.
- No mesh spans two bones except a bend mesh, which blends exactly two.
- A rigid model's root never turns, banks, bobs or squashes in battle; only `turret` turns.
- A motion names only bones its machine declares.
- Every `attack*` and `cast` motion has `release` within `(0, length)`, hides `ammo` at `release` and
  shows it again before the end.
- The human forge files (`rig.ts`, `bake.ts`, `motion.ts`, `model.ts`, `render3d/forge.ts`) do not change.

**Security model**: none (single player, no data).

**Critical test scenarios** (`tests/forgeMachine.test.ts` unless noted):
- Each machine's rig has one root, known parents, no cycles, and the bones AC-4 lists, verifies **AC-2**, **AC-4**.
- No baked mesh mixes two bones' parts; every bend vertex has two weights summing to 1, the first falling
  linearly along its segment, verifies **AC-3**.
- `clipDuration` returns the machine clip length; `contactOf` reads `release`; the view's release tick for a
  machine matches the clip, verifies **AC-7**, **AC-7b**.
- Every `Clips` job has a motion; still jobs hold the rest pose; motions name only declared bones; `base`
  is untouched outside death, verifies **AC-6**.
- Firing motions: `release` inside the clip, `ammo` hidden from `release`, shown again by the end, verifies **AC-7**.
- `bakeAmmo` returns only ammo triangles; a machine's projectile is the `'machine'` kind with that
  geometry, verifies **AC-8**.
- Scaled machines fit their cell fraction at every turn and through every motion, growing by star;
  height and scale are set as AC-9 says, verifies **AC-9**.
- Bake is deterministic and each machine stays under 60k triangles, verifies **AC-11**.
- A unit with `looks.machine` is drawn by `buildMachine` even with `sculptOn` false, verifies **AC-1**.
- Every all units suite skips by `isMachine` and still fails on a human repeat; the banner matches
  `MACHINE_MARK`, verifies **AC-12**, **AC-13**.
- In the app (`/check verify`): a machine turns its top slowly while the base stays, fires on the release
  frame, the stone leaves the cup, it flashes on a hit and breaks apart on death without turning, the
  portrait frames it whole, strings stay visible, verifies **AC-5**, **AC-6**, **AC-7**, **AC-9b**,
  **AC-10**, **AC-11**.

## Build plan

No build approach is on record, so this follows end to end slices (tracer bullet): one machine all the way
into battle first, then the others.

1. Machine types, rig check, per bone and bend bake, and `bakeAmmo` in `src/forge/machines/`; tests,
   satisfies **AC-2**, **AC-3**, **AC-11**.
2. Ballista builder (bones, clay, banner, firing, hit and death motions with `release`); tests, satisfies
   **AC-4**, **AC-6**, **AC-7**.
3. Scene: `src/render3d/machines.ts` (`buildMachine`: node tree, clips with turn, move and discrete hide
   tracks, footprint scale, height, dressing and outlines), `looks.machine`, `Look3D.machine`,
   `isMachine`, neutral looks values, the branches in `createUnitModel` and `clipDuration`, and in the
   battle view `rigid` and `aim` (root effects skipped, death without turning); portrait and viewer fit;
   satisfies **AC-1**, **AC-5**, **AC-7b**, **AC-9**, **AC-9b**, **AC-10**, **AC-13**.
4. Timing and projectile: `contactOf` and `cockedOf` at the four view sites, the machine release tick and
   early cue, and the `'machine'` shot kind in `fx3d.ts`; satisfies **AC-7**, **AC-8**.
5. Tests: `isMachine` filters in every all units suite, `MACHINE_MARK` and the banner test, satisfies
   **AC-12**, **AC-13**.
6. Catapult and Trebuchet builders, satisfies **AC-4**, **AC-6**, **AC-9**.
7. Budget check: triangle counts and bake times, fps in a battle with six machines (record in
   `docs/PLAN.md`), satisfies **AC-11**.

## Consequences

**Positive**:
- The forge can build non human models without touching the human pilot.
- Machines move like machines: rigid, hinged, with strings that bend and ammo that flies.
- The next machine (a cannon, a siege tower) is one more builder file.

**Negative / tradeoffs**:
- Two bake loops and two clip builders to keep in step; a fix to occlusion or paint in one may be owed to
  the other.
- The battle view grows a rigid model path (no bank, bob, squash or death turn, its own release timing):
  more branches in a large file.
- Machines have no fallback body: if the machine pipeline breaks, those units cannot draw at all.
- Slow turning is a real battle cost, so balance numbers for spec 0045 must include it.

**Neutral**:
- `SCULPT_PILOT` and the forge toggle no longer describe every forged unit; machines sit outside both.

## Follow-up

- [ ] Spec 0045 amended in this run: machines turn at a slow `turnSpeed` (new AC-4b), and battle shows the
  forged model (hand drawn sprites dropped from AC-8). Its balance runs must include the turn time.
- [ ] If the human forge later becomes general (Option 1), fold the machine bake and clip builder into it.
- [ ] A hand drawn sprite per machine, only if the forged model reads poorly at small pixel sizes.

## Assumptions to ratify

- Footprint fractions 0.6, 0.75, 0.9 of a cell; grids 12, 6 and 8 mm.
- Cocked fraction for machines is 0.7 × release.
- `machineRelease` falls back to 0.4 for a clip with no `release`, matching `contactFraction`.
