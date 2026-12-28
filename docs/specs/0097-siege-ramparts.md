# 0097. Siege ramparts: storming a raised castle wall

**Date**: 2026-12-08
**Status**: Accepted (built 2026-12-08). Partly superseded by 0104: the siege is now three fights

## Summary

Today a siege fights on the same open field as any battle, and its words say you defend ("Hold the
walls"). This spec turns it into an assault. The defenders' half of the board stands a cell and a half
higher as a castle wall walk, with a masonry face at the seam, ladders, towers and a keep behind it.
Stepping up onto the wall takes twice as long (a climb cost), so the height is a real rule, not only a
picture. On the act map, every siege node gets a small castle on a crag beside it, and the siege's
words now say you attack.

## Context

The siege (spec 0059 step 4) is three waves fought with one board you place once. It shares the
season's land arena (`land_<season>`, picked in `fightArena`, `src/ui/mapLand.ts:258`) and the land's
seeded terrain (`rollTerrain` in `src/core/run/siege.ts:24`) with every plain battle, so nothing on the
fight map says castle. Its copy casts you as the defender ("Hold the walls", "The walls are
breached", `src/ui/screens/SiegeScreen.tsx`), the opposite of what you want the player to feel. On the
act map the node is one more circle with a tower icon; no landmark draws the eye to it.

You compared twelve looks on a shared page (design suggestions, round 1) and picked option E, "Up the
ramparts": the enemy half raised as the wall walk, ladders against it, towers and a keep behind, and a
castle on a crag by the node on the map.

The forces: `src/core` is pure and deterministic and has no idea of height (`AGENTS.md`). The 3D view
places units through one function, `cellToWorld` (`src/render3d/BattleView3D.ts:2383`), which always
returns y 0.06, but many effects copy absolute heights (`castFx.ts`, `spellFx.ts:684`, dust puffs in
`BattleView3D.ts`), and picking raycasts a flat plane at 0.06 (`BattleView3D.ts:742`). The act map's
scenery only knows places as `{x, y, r}` (`mapScenery.ts:55`), so it cannot tell a siege from a battle
today. A balance change must be measured with numbers before and after (`AGENTS.md`).

## Requirements

**User stories**:
- As a player, I want a siege to look like storming a big castle, so it feels different from a field
  battle and worth the risk.
- As a player, I want to see a siege's castle on the act map before I choose a route, so the siege
  stands out as a destination.
- As a player, I want the climb onto the wall to matter, so the defenders' height is a real edge I
  plan around (ranged units, tanks first).

**Acceptance criteria**:
- **AC-1**: A siege wave (prepare screen and battle, `context: 'siege'`) shows the new arena theme
  `siege_rampart`: enemy rows 0 to 3 stand 1.5 world units (0.5 until 2026-12-28) higher than player rows 4 to 7, with stone
  tiles on the wall walk, a masonry face along the seam with merlons, two towers and a keep beyond the
  enemy edge, and the season's land around it. No other fight uses this theme.
- **AC-2**: Units on the raised half stand on it: their feet, health bars, selection and hover glow,
  shadows, and every effect that lands on the ground (impacts, dust, ground marks, beams) sit at the
  raised height. Picking and hovering a raised unit or cell works, and so do dragging, dropping and
  the placement overlay on the prepare screen. A test fails if `src/render3d` sets a hard coded ground
  height (a literal `0.06`, or `setY` with a literal on a ground effect) outside `groundY`.
- **AC-3**: A unit whose move crosses the seam arcs up or down the step over the move (a hop), instead
  of sliding through the masonry. Leaps and knockbacks across the seam use the same arc; a spawn
  snaps to its cell's height.
- **AC-4**: In a siege, every step taken through `moveToward` (walking, chasing and charging) from a
  player row onto an enemy row takes `config.places.siege.climbMoveCost` (2) times as long. The rule
  goes by rows, not team, so a defender stepping back up also pays. Stepping down, leaps, knockbacks
  and pulls are not charged. Pathfinding does not weigh the climb. Every other fight is unchanged.
- **AC-5**: The battle is still deterministic: the climb rule lives in `simulate.ts` and reads only
  the battle input, so a replay or a saved battle plays the same.
- **AC-6**: A siege has no terrain grid: no mud, river or rock on either half. Sieges already never
  roll fight events (`EVENTFUL` in `src/core/run/fightEvents.ts:33` leaves them out); a test pins it.
  A siege saved before this change keeps its terrain in the engine, but the view draws no terrain on
  `siege_rampart`.
- **AC-7**: The castle shows the wave being fought, at fixed (not seeded) spots: wave 1 has ladders on
  the seam at board columns 2 and 5, wave 2 adds columns 0 and 7, wave 3 keeps all four and the front
  turret nearest the camera (the corner beyond column 7, by the seam) burns, in view in both the prepare
  and battle cameras. A replay shows the wave it replays; the arena library and the testing
  area show wave 2.
- **AC-8**: On the act map, every siege node has a castle on a crag beside it (the small landmark
  size), linked to the node by a short road, with a seeded castle name. It never overlaps a place,
  road, name or other landmark, and the boss's arena landmark is unaffected.
- **AC-9**: The siege's words say you attack: the dialog's card reads "Storm the walls", a lost siege
  reads "Repelled from the walls", a won wave reads "Wave N of 3 is taken", and the battle bar reads
  "Siege: storming wave N of 3".
- **AC-10**: Balance is measured with the same run seeds every time: a wave's win rate is waves won
  over waves attempted, with at least 300 attempts per wave number (raise `--runs` until there are).
  Three numbers are recorded in `docs/PLAN.md`: the baseline, after removing terrain, and after the
  climb. If a wave's rate ends more than 3 points below the baseline, that wave's `waveBudget` is
  lowered until it is back within 3 points, and the change is recorded too.
- **AC-11**: The arena library (testing area) lists the new theme, and `npm run check` passes.

## Options considered

### Option 1: Raised half drawn only, flat engine

The view lifts the enemy half and hops units across the seam; the battle engine does not change.

**Pros**:
- No balance risk; the sims and the match model stay valid.

**Cons**:
- The height is decoration; a sharp player sees it changes nothing.

### Option 2: Raised half plus a climb cost (chosen)

As option 1, and a walking step up onto the wall is slower, a rule the engine applies from a flag on
the battle input. It follows the mud precedent (`mudMoveCost`, spec 0036).

**Pros**:
- The look and the rule agree: storming a wall is harder than walking a field.
- One small, deterministic rule in one function (`moveToward`), with a known precedent.

**Cons**:
- Sieges get harder; needs a measured balance pass.

### Option 3: High ground bonus for defenders

Defenders on the wall get extra range or damage.

**Pros**:
- Strong flavour for ranged defenders.

**Cons**:
- Touches stat code paths across many abilities; larger balance blast radius than a move cost.

## Decision

**Chosen option**: Option 2: Raised half plus a climb cost.

A siege fights on a new `siege_rampart` arena with the enemy half raised 0.5, units hop across the
seam, a walking step up costs 2 times as long, and the act map draws a castle beside every siege node.

## Rationale

You chose the climb cost over the look only version, so the wall means something in play. A move
duration multiplier is the smallest rule that does it: it lives in one place (`moveToward`,
`simulate.ts:1547`) next to the mud multiplier, it is deterministic, and it leaves stats and abilities
alone, so the balance check is one number per wave. Charging every step through `moveToward` (walks,
chases and charges alike) and leaving leaps, knockbacks and pulls free keeps the rule in one place and
easy to explain. Putting the wave in the battle input (`siegeWave`) rather than a bare flag means the
rule and the picture can never disagree, even in a replay.

The height in the view goes through one new ground height function rather than patching numbers in
place, because the survey found effects hard coding y in about twenty spots; one function keeps a
future raised arena cheap. Procedural meshes through the ink patch match how the arena's other props
are built and need no new assets. The castle on the map follows the boss arena precedent (spec 0093)
but needs the node kind, which scenery does not get today, so `places` gains an optional kind.

## Feature design

**Data model sketch** (no saved data changes shape in a breaking way):
- `BattleInput.siegeWave?: 1 | 2 | 3` (`src/core/battle/types.ts`): the siege wave this battle is.
  When set, the climb rule is on and the view draws that wave's ladders and fire. Absent means a flat
  fight. Optional, so old saves and replays still load. Because it lives in the input, a replay or the
  run history shows the same wave and rule.
- `config.places.siege.climbMoveCost: number` (`src/content/config.ts`, type in
  `src/core/config/types.ts`): 2.
- `SiegeState.terrain` and `SiegeState.layout` stop being set for new sieges (`rollTerrain` is not
  called); the fields stay optional so a siege saved mid run still loads.
- `ArenaThemeId` gains `siege_rampart`; `ArenaTheme` gains `raise?: number` (0.5 for this theme) and a
  new `GroundKind` for the wall walk stone (the arena test wants a unique ground per theme).
- `SceneryInput.places[]` gains `kind?: 'siege'` (`src/ui/mapScenery.ts:55`), filled by `sceneryInput`
  (`src/ui/mapLand.ts`).

**State transitions**: none new. The siege phase flow is unchanged.

**Interface surface** (functions, not endpoints):
| Function | Change | Inputs | Output |
|---|---|---|---|
| `moveToward` (`simulate.ts`) | multiply `dur` by `climbMoveCost` when `input.siegeWave` and `from.y >= HALF` and `step.y < HALF` | unit, step | longer `busyUntil`, `arriveTick` |
| `enterSiege` (`siege.ts`) | stop calling `rollTerrain` | run state | siege without terrain |
| `nextWaveInput` (`siege.ts`), siege prepare battle (`run.ts:313`) | set `siegeWave: wave + 1` when the context is `siege` | run state | `BattleInput` |
| `siegeWaveOf(input)` (new, `src/ui`) | the wave to draw: `input.siegeWave` for a battle or replay; prepare phase: `phase.siege.wave + 1`; library and testing area: 2 | input or phase | 1 to 3 |
| `fightArena` (`mapLand.ts:258`) | node type `siege` returns `{ theme: 'siege_rampart', land }` | node | theme, land |
| `groundY(x, y)` (new, `BattleView3D.ts`) | 0.06, plus `theme.raise` for enemy rows | cell (fractional ok) | world y |
| `cellToWorld` | y from `groundY` | cell | world position |
| `placeUnit` | adds a hop arc when from and to rows sit on different halves | move | position |
| picking (`spotAt`) | raycast against both half planes, keep the hit inside its half | pointer | cell |
| `siegeCastle(wave)` (new, `src/render3d/siegeCastle.ts`) | builds face, merlons, towers, keep, ladders, fire | wave 1 to 3 | Three group |
| `castleMark(x, y, season, name)` (new, `src/ui/mapCastles.ts`) | ink drawing of a castle on a crag | spot | `{ svg, rx, ry, name }` |

**Value sourcing**:
| Action | Value | Source |
|---|---|---|
| Pick the arena | theme `siege_rampart` | node type `siege` (`run.map.nodes[node].type`) in `fightArena` |
| Pick the arena | season of the surrounding land | `landAround(run, node, arena).season`, as for every land fight |
| Raise the half | 0.5 | `ARENA_THEMES.siege_rampart.raise` |
| Climb rule on | flag | `BattleInput.siegeWave` present, set where siege inputs are built |
| Climb cost | 2 | `config.places.siege.climbMoveCost` |
| Which side is raised | enemy rows 0 to 3 | `HALF` in `src/core/board.ts` |
| Ladders and fire | wave being fought, 1 to 3 | `siegeWaveOf`: `input.siegeWave` in battle and replay, `phase.siege.wave + 1` in prepare, 2 in the library and testing area |
| Ladder and fire spots | columns 2 and 5, then 0 and 7; the front turret beyond column 7 | fixed in `siegeCastle.ts` (AC-7) |
| Map castle spot | a free spot near each siege node | `places[].kind === 'siege'`, placement like the boss arena (`mapScenery.ts:646`) |
| Map castle name | seeded from `NAMES.town` plus "Castle" | `rng(seed)` already used by scenery |
| Copy | the four strings in AC-9 | `SiegeScreen.tsx`, `BattleScreen.tsx:225` |

**Key invariants**:
- `src/core` stays pure: the climb rule reads only `BattleInput` and config.
- Same input, same result: replays of a siege wave match the live fight.
- Every fight that is not a siege wave renders and simulates exactly as before.
- No unit or effect on the raised half renders below the wall walk's surface.

**Security model**: not applicable (single player, local state).

**Critical test scenarios**:
- Climb: a melee unit walking from row 4 to row 3 with `siegeWave` set takes twice the ticks of the same
  step without it; stepping 3 to 4 does not; a knockback across the seam does not. Verifies **AC-4**.
- Determinism: the same siege input simulated twice gives the same events. Verifies **AC-5**.
- Siege input: a started siege has no terrain; every `context: 'siege'` input (first wave from the
  prepare phase, later waves from `nextWaveInput`) carries the right `siegeWave`; a plain battle's
  input has none; a siege node never rolls a fight event. Verifies **AC-4**, **AC-6**, **AC-7**.
- Charge: a charging unit crossing up pays the climb; a leap does not. Verifies **AC-4**.
- Hard coded heights: the guard test over `src/render3d` passes. Verifies **AC-2**.
- Arena: `fightArena` returns `siege_rampart` for a siege node and `land_*` for a battle node.
  Verifies **AC-1**.
- Ground height: `groundY` returns 0.56 on enemy rows and 0.06 on player rows for the siege theme, 0.06
  everywhere for others. Verifies **AC-2**.
- Map: on 12 seeded maps every siege node gets exactly one castle, none overlaps a place or road, and
  the boss arena count (`ml-arena`) is unchanged. Verifies **AC-8**.
- Theme tests: the new theme has a name, blurb, unique background and ground, an `ATMOSPHERE` entry
  and an `arenaLife` case. Verifies **AC-11**.

## Build plan

No build approach is recorded in `AGENTS.md` or a scope; ordered as end to end slices (assumed).

1. Measure first: add per wave siege win rates to `npm run sim` output (`src/tools/sim.ts`), run it
   at 500 runs, and record the baseline in `docs/PLAN.md`. Satisfies **AC-10**.
2. Terrain: `enterSiege` stops rolling terrain; run the sim again with the same seeds and record the
   second number. Satisfies **AC-6**, **AC-10**.
3. Engine: `BattleInput.siegeWave`, `config.places.siege.climbMoveCost`, the multiplier in
   `moveToward`; set `siegeWave` in `nextWaveInput` and the siege prepare battle in `run.ts`. Tests in
   `tests/siege.test.ts` and a battle test. Satisfies **AC-4**, **AC-5**, **AC-7**.
4. Balance: run the sim again with the same seeds; if any wave ends more than 3 points below the
   baseline, lower that wave's `waveBudget` and repeat; run `npm run match-model`; record the numbers
   in `docs/PLAN.md`. Satisfies **AC-10**.
5. Theme: `siege_rampart` in `arenaThemes.ts` (tiles, wall walk ground kind, `raise: 0.5`, light),
   its `ATMOSPHERE` entry and `arenaLife` case; `fightArena` returns it for siege nodes. Satisfies
   **AC-1**, **AC-11**.
6. Ground height: `groundY`, used by `cellToWorld`, the cell tiles (`arenaGround.ts` `buildCells`
   takes the raise), the seam, the hover glow, the placement overlay, and every absolute y the survey
   listed (`castFx.ts`, `spellFx.ts:684`, dust and puff spots in `BattleView3D.ts`, shaped shot ends);
   picking and dropping against two planes; lineup camera fit includes the raise; no terrain drawn on
   this theme. Update the `buildCells` test to allow the raise, and add the hard coded height guard
   test. Satisfies **AC-2**, **AC-6**.
7. Hop: in `placeUnit`, add an arc over the move when the rows cross the seam, eased over the move.
   Satisfies **AC-3**.
8. Castle: `src/render3d/siegeCastle.ts` builds the masonry face along the seam, merlons on cell
   borders, two towers with roofs and banners, the keep beyond the far edge, ladders and a turret fire,
   all through the ink patch; `arena.ts` adds it for the theme and rebuilds ladders and fire for the
   wave from `siegeWaveOf`, passed to `Board3D` and `BattleView3D` as an optional prop. Satisfies **AC-1**, **AC-7**.
9. Map: `places[].kind`, `castleMark` in a new `src/ui/mapCastles.ts` (class `ml-castle`, not
   `ml-arena`), placed in `drawScenery` after the boss arena for each siege node, with a spur road and
   a name; tests in `tests/mapCastles.test.ts`. Satisfies **AC-8**.
10. Copy: the four strings in `SiegeScreen.tsx` and `BattleScreen.tsx`. Satisfies **AC-9**.
11. Gate: `npm run check`, then look at a siege in the browser for each wave. Satisfies **AC-11**.

## Consequences

**Positive**:
- The siege reads as an assault on the fight map and stands out on the act map.
- The engine gains a reusable height rule and the view a single ground height function, so another
  raised arena later is cheap.

**Negative / tradeoffs**:
- Sieges get harder for the same gold until the measured budget pass lands; the bot's siege choice
  (`bot.ts:399`, team power comparison) does not see the climb, so it may keep going a wave too long.
- About twenty effect call sites change to read ground height; a missed one shows a puff or impact
  inside the wall. The browser check per wave is the guard.
- A siege loses its terrain variety (mud, rivers, rocks).
- More scenery per map: busy maps may place a siege castle a little further from its node.

**Neutral**:
- Old saves mid siege still load: the new input flag and the terrain fields are optional.
- The even match bank must be rebuilt after the balance change (`npm run match-model`).
- Updated 2026-12-08: the wave 3 fire moved from the left back tower to the near front turret. The
  camera orbits from the +x, +z side, so the back tower beyond column 0 was never in frame (found by
  `/check verify`, fixed in `cf57f3f`).

## Follow-up

- [ ] Teach the bot's siege choice about the climb cost if the sim shows it leaving too late.
- [ ] Decide later whether a won siege leaves the castle on the map flying your banner.
