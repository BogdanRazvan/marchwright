# Review, main (98abc02..cf57f3f, spec 0097 siege ramparts), 2026-12-08

**Reviewed by**: claude-opus-5-5 (fresh reviewer session; author session unknown)
**Scope**: 35 files, commit range 98abc02..HEAD (1257d98, cf57f3f) on main
**Verdict**: Changes requested

## Summary
The change turns a siege into an assault: a `siege_rampart` arena whose enemy half stands 0.5 higher, a
castle built in code, a hop across the seam, a 2x climb cost in `moveToward`, no terrain on sieges, a castle on
the act map, and the new wording. The engine part is small, pure and deterministic, and it degrades cleanly when
`siegeWave` is absent (old saves, plain fights). Most of the height work is consistent and goes through
`groundTop`/`atGround`/`onGround`/`floorLift`. The main issue: three status effect emitters in `BattleView3D.ts`
still use absolute heights, so on the raised half they spawn inside the wall, which breaks AC-2. The guard test's
regex does not catch the `this.v.set(x, 0.12, z)` form they use. The rest are smaller cache, test and doc gaps.

## Major

### 🟠 Status effects on the wall walk spawn inside the masonry, `src/render3d/BattleView3D.ts:2724`
**Problem**: Three emitters still set absolute world heights: buff motes `this.v.set(p.x, 0.15, p.z)` (2737),
root vines `this.v.set(p.x, 0.12, p.z)` (2724) and the death dissolve sparkles
`this.v.set(u.group.position.x, 0.15, u.group.position.z)` (2656). On `siege_rampart` the wall walk's top is
0.56, so these particles start about 0.4 below a defender's feet, inside the stone block.
**Why it matters**: This breaks AC-2 and the spec's invariant "No unit or effect on the raised half renders below
the wall walk's surface". Buff motes run continuously on any buffed defender, and every unit that dies on the wall
walk dissolves, so this shows up in most siege waves. The guard test (`tests/arenaThemes.test.ts:107`) misses it
because its regex only matches `.setY(lit)`, single letter `x.y = lit;` and `position.set(.., 0.0d, ..)`, not
`this.v.set(x, 0.12, z)`.
**Suggested fix**: Route the three through `atGround` (or use `p.y + k` as the leaf mark at 2713 already does).
Widen the guard regex to cover any `.set(<expr>, <literal>, <expr>)` that names a world position, so a later
literal height fails the test.

## Minor

### 🟡 Prewarm builds a siege arena no view ever uses, `src/render3d/arena.ts:138`
**Problem**: `prewarmArenas` calls `builtArena(id)` with no wave, which caches under the key `siege_rampart`.
`buildArena` always passes a wave for a raised theme (`siegeWave ?? 2`), so it looks up `siege_rampart@2`, or
`siege_rampart#<land>@N` in a run. The prewarmed build (the whole castle plus bare land) is never hit.
**Why it matters**: The idle-time prewarm work is wasted, and the first siege still pays the full build.
**Suggested fix**: Have prewarm pass the default wave for raised themes, or key the default wave without a suffix.

### 🟡 Each wave rebuilds the whole land arena to swap ladders and fire, `src/render3d/arena.ts:147`
**Problem**: The cache key gains `@wave`, so waves 1, 2 and 3 at the same siege are three full builds
(layLand, merging, the castle). Each one is also a `#` land key, so a siege fills 3 of the 5 land slots in the
LRU and pushes out arenas of other recent places.
**Why it matters**: There is a build stall before waves 2 and 3, and more churn in the land cache.
**Suggested fix**: Build the castle base once per land, then add the per-wave ladders and flames to the clone in
`buildArena`. These are a handful of meshes and do not need merging.

### 🟡 The testing area draws the wall but fights flat, `src/ui/screens/TestingArea.tsx:125`
**Problem**: The `siege_rampart` theme can be picked in the testing area (the library lists it). The view raises
the enemy half and shows wave 2, but `inputOf` never sets `siegeWave`, so no climb cost applies.
**Why it matters**: The spec's own rationale is "the rule and the picture can never disagree". Here they do, and
fight-stats batches the user saves from the testing area on this arena would measure the wrong rule.
**Suggested fix**: When the arena is `siege_rampart`, set `siegeWave: 2` on the test input, or leave the theme out
of the testing area's picker.

### 🟡 Ground rings drift up on every arena, not just sieges, `src/render3d/fx3d.ts:476`
**Problem**: `ring` now sets `0.08 + floorLift(at)`, and `floorLift` is `at.y - 0.06`. Several callers pass a point
already above 0.06: the hit shockwave at feet 0.09 (`BattleView3D.ts:4037`), the heavy blow thump and the arrive
puff at 0.08. Before the change their rings drew at 0.08; now they draw at 0.10 to 0.11 on flat arenas too.
**Why it matters**: The shift is small, but it breaks the invariant "every fight that is not a siege wave renders
exactly as before", and the ring can float visibly over flat tiles at low camera angles.
**Suggested fix**: Base `floorLift` on the ground under the point (`groundY(z) - 0.06`, passed in from the view),
not on the point's own y. Or have those callers pass the feet at ground height.

### 🟡 A siege node may silently get no castle, `src/ui/mapScenery.ts:669`
**Problem**: The placement tries 9 distances x 18 angles out to 250 px. If none fits, the loop ends and no castle
or footpath is drawn, and nothing logs or falls back.
**Why it matters**: AC-8 says every siege node has one. The 12 seed test passes, but busy maps (more sieges, a
lake, mountains, the boss arena) can run out of spots.
**Suggested fix**: Fall back to a smaller margin (`fits(..., 0)`), or to the best partial spot. Widen the test to
more seeds and map sizes.

### 🟡 Ladders stand over units in row 4 (known), `src/render3d/siegeCastle.ts:166`
**Problem**: The ladder foot is at z = 0.57, inside row 4's cell, so a unit at columns 0, 2, 5 or 7 of row 4
stands in the rails.
**Why it matters**: This is cosmetic, but those are front-line cells where melee units start.
**Suggested fix**: Shorten `run` so the foot ends near z 0.3, or lean the ladders into the face.

### 🟡 Spec, PLAN and a test comment still say the left tower burns, `docs/specs/0097-siege-ramparts.md:70`
**Problem**: cf57f3f moved the fire to the near (+x) front turret. Spec AC-7 (line 70), the value table (line 185),
`docs/PLAN.md:2914` and `tests/arenaThemes.test.ts:97` still describe the left, back tower.
**Suggested fix**: Update all four to "the near front turret (+x, by the seam)" and record why (the camera never
framed the back tower).

### 🟡 Spec test scenarios not covered, `tests/ramparts.test.ts:25`
**Problem**: Several "critical test scenarios" the spec lists have no test:
- a charge crossing up pays the climb;
- a leap and a knockback across the seam do not;
- a defender stepping back up pays (the rule goes by rows, not team);
- `fightArena` returns `siege_rampart` for a siege node;
- `useFightArena` picks the wave from the battle input and from the prepare phase.
The determinism test only reruns the same input, which passes for any code without `Math.random`.
**Why it matters**: The rows-not-team rule and the leap/knockback exemption are branching behavior that a later
refactor of `moveToward`, `leap` or `knockback` could flip without any test noticing.
**Suggested fix**: Add the battle cases in `ramparts.test.ts` and a `fightArena` siege case in
`mapLand.test.ts`. Extract the wave choice in `useFightArena` into a pure function and test it.

## Nits
- ⚪ `src/render3d/BattleView3D.ts:1309`: `hit.setZ(-0.5)` is a magic number. Name it, for example as the wall
  walk's front row centre, `HALF - 1 - (BOARD_H - 1) / 2`.
- ⚪ `src/render3d/BattleView3D.ts:1087`: In a prepare phase saved mid siege before this change, the engine keeps its
  terrain (rocks block placement and walking) but the view hides it. This is accepted in AC-6, but worth a line in
  the save notes.
- ⚪ `src/render3d/siegeCastle.ts:4`: The header comment's last line runs well past the project's line width.
- ⚪ `tests/arenaThemes.test.ts:105`: The guard test reads files by relative path (`src/render3d/...`), so it
  depends on the cwd. Use `new URL(..., import.meta.url)`.

## Strengths
- The engine rule is minimal and correct: one multiplier in `moveToward`, next to the mud precedent. It reads only
  `BattleInput.siegeWave` and config, so it stays deterministic. With `siegeWave` absent (old saves, replays,
  plain fights) the rule is simply off, with no migration.
- Most effects go through one ground helper (`groundTop`, `atGround`, `onGround`, `floorLift`). The two-plane
  picking that snaps face hits to the front row is a neat solution, and `bot.ts` and `sim.ts` now report win
  rates per wave, which made the AC-10 balance check measurable (recorded before and after in PLAN).

## Test coverage
Covered: the climb cost (up is charged; down and moves along a level are not), the siege input carrying
`siegeWave` for waves 1 to 3 with no terrain or fight event, a plain battle without it, `groundTop` per theme,
raised `buildCells`, the castle's ladder columns and fire spot, map castles on 12 seeds (count, clear of places and
roads, arena unaffected), and a regex guard for literal ground heights. All four suites pass. Not covered: charge,
leap and knockback across the seam, a defender climbing back up, `fightArena`/`useFightArena` for sieges, the hop
arc, the picking planes, and the emitter heights the guard regex misses (see Major).
